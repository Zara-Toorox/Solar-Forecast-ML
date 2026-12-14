# ******************************************************************************
# @copyright (C) 2026 Zara-Toorox - Solar Forecast Energy AI DB-Version
# * This program is protected by a Proprietary Non-Commercial License.
# 1. Personal and Educational use only.
# 2. COMMERCIAL USE AND AI TRAINING ARE STRICTLY PROHIBITED.
# 3. Clear attribution to "Zara-Toorox" is required.
# * Full license terms: https://github.com/Zara-Toorox/ha-solar-forecast-eai/blob/main/LICENSE
# ******************************************************************************

"""Out-of-process training for the EAI Ridge and LSTM models.

The numeric training runs in a separate Python process with lowered CPU
priority, so the Home Assistant event loop stays responsive while a model
trains. The parent hands over the complete trainer state and takes the
trained state back; the training code itself is the unchanged
``_train_in_process`` of each model.

Exempt from PyArmor obfuscation: the file is started as a script.

@zara
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import sys
from typing import Any, Dict, List, Optional

_LOGGER = logging.getLogger(__name__)

# Only a guard against a hung worker: before the worker, training had no time
# limit, and 200 LSTM epochs on slow hardware take well over half an hour.
WORKER_TIMEOUT_SECONDS = 3 * 3600.0
WORKER_PRIORITY_NICE = 10
_THREAD_ENV_NAMES = (
    "OMP_NUM_THREADS",
    "MKL_NUM_THREADS",
    "OPENBLAS_NUM_THREADS",
    "VECLIB_MAXIMUM_THREADS",
    "NUMEXPR_NUM_THREADS",
)
_PROGRESS_MARKERS = (
    "Training V3.0:",
    "Epoch ",
    "Early stopping",
    "Training complete:",
    "TinyRidge training started",
    "TinyRidge trained",
)


class WorkerTrainingError(RuntimeError):
    """The worker failed before the model trainer produced a result."""


def _resolve_worker_threads() -> int:
    configured = os.environ.get("EAI_TRAIN_WORKER_THREADS")
    if configured:
        try:
            return max(1, int(configured))
        except ValueError:
            return 1
    cpu_count = os.cpu_count() or 2
    return max(1, min(2, cpu_count // 2))


def _capped_thread_env(env: Dict[str, str]) -> Dict[str, str]:
    """Cap BLAS/OpenMP threads; an inherited lower limit is kept."""
    limit = _resolve_worker_threads()
    for name in _THREAD_ENV_NAMES:
        try:
            inherited = int(env.get(name, ""))
        except ValueError:
            inherited = 0
        env[name] = str(min(limit, inherited) if inherited > 0 else limit)
    return env


def _build_worker_env() -> Dict[str, str]:
    env = _capped_thread_env(os.environ.copy())
    env.setdefault("PYTHONUNBUFFERED", "1")
    return env


def _lower_worker_priority() -> None:
    """Schedule the worker behind Home Assistant. @zara"""
    try:
        current = os.getpriority(os.PRIO_PROCESS, 0)
        if current < WORKER_PRIORITY_NICE:
            os.setpriority(os.PRIO_PROCESS, 0, WORKER_PRIORITY_NICE)
    except (AttributeError, OSError):
        pass


def _json_default(value: Any) -> Any:
    """Serialize numpy scalars and arrays that reach the payload."""
    if hasattr(value, "tolist"):
        return value.tolist()
    if hasattr(value, "item"):
        return value.item()
    raise TypeError(f"Object of type {type(value).__name__} is not JSON serializable")


def _encode_payload(payload: Dict[str, Any]) -> bytes:
    return json.dumps(payload, default=_json_default).encode("utf-8")


def _is_progress_line(line: str) -> bool:
    return any(marker in line for marker in _PROGRESS_MARKERS)


async def _feed_stdin(process: asyncio.subprocess.Process, data: bytes) -> None:
    if process.stdin is None:
        return
    try:
        process.stdin.write(data)
        await process.stdin.drain()
    finally:
        process.stdin.close()


async def _read_stdout(process: asyncio.subprocess.Process) -> bytes:
    if process.stdout is None:
        return b""
    return await process.stdout.read()


async def _stream_stderr(process: asyncio.subprocess.Process) -> str:
    if process.stderr is None:
        return ""
    lines: List[str] = []
    while True:
        raw = await process.stderr.readline()
        if not raw:
            break
        line = raw.decode("utf-8", errors="ignore").rstrip()
        lines.append(line)
        if _is_progress_line(line):
            _LOGGER.info("Training worker: %s", line)
        else:
            _LOGGER.debug("Training worker: %s", line)
    return "\n".join(lines[-50:]).strip()


async def async_run_worker(
    payload: Dict[str, Any],
    *,
    timeout_seconds: float = WORKER_TIMEOUT_SECONDS,
) -> Dict[str, Any]:
    """Run one training job in the worker process and return its JSON result.

    Raises ``WorkerTrainingError`` on start failure, timeout, crash or
    invalid output. A cancelled caller terminates the worker.
    """
    loop = asyncio.get_running_loop()
    # A large training set is serialized off the event loop.
    input_bytes = await loop.run_in_executor(None, _encode_payload, payload)
    worker_path = os.path.abspath(__file__)

    process: Optional[asyncio.subprocess.Process] = None
    try:
        process = await asyncio.create_subprocess_exec(
            sys.executable,
            "-u",
            worker_path,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            env=_build_worker_env(),
        )
        async with asyncio.timeout(timeout_seconds):
            stdout, stderr_text, _rc, _fed = await asyncio.gather(
                _read_stdout(process),
                _stream_stderr(process),
                process.wait(),
                _feed_stdin(process, input_bytes),
            )
    except TimeoutError as err:
        await _kill(process)
        raise WorkerTrainingError(
            f"Training worker timed out after {int(timeout_seconds)} seconds"
        ) from err
    except asyncio.CancelledError:
        _LOGGER.info("Training worker cancelled, terminating process")
        await _kill(process)
        raise
    except Exception as err:
        await _kill(process)
        raise WorkerTrainingError(f"Training worker could not run: {err}") from err

    if process.returncode != 0:
        raise WorkerTrainingError(
            f"Training worker exit code {process.returncode}: {stderr_text}"
        )
    try:
        # Weights and Adam moments are decoded off the event loop as well.
        result = await loop.run_in_executor(None, json.loads, stdout.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as err:
        raise WorkerTrainingError(f"Training worker returned invalid output: {err}") from err
    if not isinstance(result, dict) or not result.get("completed"):
        message = result.get("error_message") if isinstance(result, dict) else None
        raise WorkerTrainingError(message or "Training worker returned no trainer result")
    return result


async def _kill(process: Optional[asyncio.subprocess.Process]) -> None:
    if process is None or process.returncode is not None:
        return
    try:
        process.kill()
    except ProcessLookupError:
        return
    try:
        await process.wait()
    except Exception:
        pass


# --- Trainer state hand-over -------------------------------------------------


def _adam_state(model: Any) -> Dict[str, Dict[str, Any]]:
    return {
        "m": {key: value.tolist() for key, value in model.m.items()},
        "v": {key: value.tolist() for key, value in model.v.items()},
    }


def _apply_adam_state(model: Any, state: Optional[Dict[str, Dict[str, Any]]]) -> None:
    """Restore Adam moments; ``set_weights`` resets them, so call it afterwards."""
    if not state:
        return
    import numpy as np

    for slot in ("m", "v"):
        target = getattr(model, slot)
        for key, value in (state.get(slot) or {}).items():
            if key in target:
                target[key] = np.array(value, dtype=float).reshape(target[key].shape)


def lstm_job(model: Any) -> Dict[str, Any]:
    """Constructor config, weights and trainer state of a parent-side LSTM."""
    return {
        "config": {
            "input_size": model.input_size,
            "hidden_sizes": [model.hidden1, model.hidden2],
            "sequence_length": model.sequence_length,
            "num_outputs": model.num_outputs,
            # The constructor takes the schedule maximum, not the current rate.
            "learning_rate": model.lr_max,
            "dropout": model.dropout,
            "num_heads": model.num_heads,
        },
        "weights": model.get_weights(),
        "state": {
            "learning_rate": model.learning_rate,
            "lr_min": model.lr_min,
            "noise_std": model.noise_std,
            "adam": _adam_state(model),
        },
    }


def apply_lstm_result(model: Any, result: Dict[str, Any]) -> None:
    """Take the trained weights and trainer state into the parent-side LSTM."""
    model.set_weights(result["weights"])
    state = result.get("state") or {}
    if state.get("learning_rate") is not None:
        model.learning_rate = float(state["learning_rate"])
    _apply_adam_state(model, state.get("adam"))


def ridge_job(model: Any) -> Dict[str, Any]:
    return {
        "config": {
            "input_size": model.input_size,
            "hidden_size": model.hidden_size,
            "sequence_length": model.sequence_length,
            "num_outputs": model.num_outputs,
        },
        "weights": model.get_weights(),
        "state": {},
    }


def apply_ridge_result(model: Any, result: Dict[str, Any]) -> None:
    model.set_weights(result["weights"])


async def async_train_in_worker(
    model: Any,
    model_type: str,
    X_sequences: List[Any],
    y_targets: List[Any],
    training_params: Dict[str, Any],
) -> Dict[str, Any]:
    """Train ``model`` out of process; the result matches ``model.train``.

    Trained weights and trainer state are written back only when the
    trainer reports success. A worker failure (start, crash, timeout,
    invalid output) raises ``WorkerTrainingError`` like an exception in the
    former in-process training: the caller keeps its active model. There is
    deliberately no in-process retry.
    """
    if model_type == "lstm":
        job = lstm_job(model)
    elif model_type == "ridge":
        job = ridge_job(model)
    else:
        raise ValueError(f"Unsupported model type for worker training: {model_type}")

    payload = {
        "model_type": model_type,
        "X_data": X_sequences,
        "y_targets": y_targets,
        "training_params": training_params,
        **job,
    }
    try:
        result = await async_run_worker(payload)
    except WorkerTrainingError as err:
        _LOGGER.warning("%s training worker failed: %s", model_type, err)
        raise

    train_result = result.get("train_result") or {}
    if train_result.get("success"):
        if model_type == "lstm":
            apply_lstm_result(model, result)
        else:
            apply_ridge_result(model, result)
    return train_result


# --- Worker process ------------------------------------------------------------


def _run_job(input_data: Dict[str, Any]) -> Dict[str, Any]:
    model_type = input_data["model_type"]
    config = input_data.get("config") or {}
    weights = input_data.get("weights")
    state = input_data.get("state") or {}
    params = input_data.get("training_params") or {}

    if model_type == "lstm":
        from custom_components.solar_forecast_eai.ai.ai_tiny_lstm import TinyLSTM

        model = TinyLSTM(
            input_size=config["input_size"],
            hidden_sizes=tuple(config["hidden_sizes"]),
            sequence_length=config["sequence_length"],
            num_outputs=config["num_outputs"],
            learning_rate=config["learning_rate"],
            dropout=config["dropout"],
            num_heads=config["num_heads"],
        )
        if weights:
            model.set_weights(weights)
        if state.get("lr_min") is not None:
            model.lr_min = float(state["lr_min"])
        if state.get("noise_std") is not None:
            model.noise_std = float(state["noise_std"])
        if state.get("learning_rate") is not None:
            model.learning_rate = float(state["learning_rate"])
        _apply_adam_state(model, state.get("adam"))

        train_result = asyncio.run(model._train_in_process(
            X_sequences=input_data["X_data"],
            y_targets=input_data["y_targets"],
            **params,
        ))
        return {
            "completed": True,
            "train_result": train_result,
            "weights": model.get_weights(),
            "state": {
                "learning_rate": model.learning_rate,
                "adam": _adam_state(model),
            },
        }

    if model_type == "ridge":
        from custom_components.solar_forecast_eai.ai.ai_tiny_ridge import TinyRidge

        model = TinyRidge(
            input_size=config["input_size"],
            hidden_size=config["hidden_size"],
            sequence_length=config["sequence_length"],
            num_outputs=config["num_outputs"],
        )
        if weights and weights.get("weights") is not None:
            model.set_weights(weights)
        train_result = asyncio.run(model._train_in_process(
            X_sequences=input_data["X_data"],
            y_targets=input_data["y_targets"],
            **params,
        ))
        return {
            "completed": True,
            "train_result": train_result,
            "weights": model.get_weights(),
            "state": {},
        }

    return {"completed": False, "error_message": f"Unsupported model type: {model_type}"}


def main() -> None:
    """Worker entry point: JSON job on stdin, JSON result on stdout. @zara"""
    import traceback

    for name, value in _capped_thread_env(dict(os.environ)).items():
        os.environ[name] = value
    _lower_worker_priority()

    real_stdout = sys.stdout
    # Anything printed by imported code must not corrupt the JSON result.
    sys.stdout = sys.stderr
    logging.basicConfig(level=logging.INFO, format="%(message)s", stream=sys.stderr, force=True)

    ai_dir = os.path.dirname(os.path.abspath(__file__))
    config_dir = os.path.dirname(os.path.dirname(os.path.dirname(ai_dir)))
    if config_dir not in sys.path:
        sys.path.insert(0, config_dir)

    try:
        result = _run_job(json.load(sys.stdin))
    except Exception as err:
        result = {
            "completed": False,
            "error_message": f"Worker exception: {err}",
            "traceback": traceback.format_exc(),
        }
    json.dump(result, real_stdout, default=_json_default)
    real_stdout.flush()


if __name__ == "__main__":
    main()
