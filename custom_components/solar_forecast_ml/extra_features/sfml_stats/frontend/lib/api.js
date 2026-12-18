/* ============================================================
   SFML Stats Dashboard - API Client with Caching
   ============================================================ */

// Palette colour from the active theme (modern.css custom properties).
// Returns "" when the property is missing so callers keep their own fallback.
window.sfmlThemeColor = window.sfmlThemeColor || function (name, alpha) {
    try {
        const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        if (alpha == null || !/^#[0-9a-f]{6}$/i.test(value)) return alpha == null ? value : "";
        const n = parseInt(value.slice(1), 16);
        return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
    } catch (error) {
        return "";
    }
};

const SFML_API_BRIDGE_PROTOCOL = "sfml-api-bridge-v1";
const SFML_API_BRIDGE_PATH = "/sfml-stats-api-bridge";
const SFML_EXTERNAL_AUTH_CALLBACK = "externalAuthSetToken";
const SFML_EXTERNAL_AUTH_TIMEOUT_MS = 10000;
// Authenticated writes may trigger longer server work (log collection, upstream calls).
const SFML_API_BRIDGE_POST_TIMEOUT_MS = 60000;
const SFML_DEV_MODE_TTL_MS = 30000;
const SFML_DEV_GATED_PATHS = new Set([
    "/api/sfml_stats/forecast_comparison",
    "/api/sfml_stats/weather_comparison",
    "/api/sfml_stats/ai_status",
    "/api/sfml_stats/solar/shadow_fingerprint",
    "/api/sfml_stats/solar/shadow_movement",
    "/api/sfml_stats/modern/replay",
    "/api/sfml_stats/modern/models",
    "/api/sfml_stats/modern/heatmap",
    "/api/sfml_stats/modern/milestones",
    "/api/sfml_stats/modern/trends",
    "/api/sfml_stats/modern/weather-energy/day",
    "/api/sfml_stats/modern/weather-energy/impact",
    "/api/sfml_stats/modern/weather-energy/comparable-days",
    "/api/sfml_stats/modern/eai/building",
    "/api/sfml_stats/modern/eai/diagnostics",
]);

const sfmlApiRandomId = () => {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID().replaceAll("-", "");
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
};

const sfmlAuthenticatedEndpoint = (value, origin = window.location.origin) => {
    if (typeof value !== "string" || value.length > 2048) return null;
    if (/\\|%(?:2f|5c|00)/i.test(value)) return null;
    let parsed;
    try {
        parsed = new URL(value, origin);
    } catch (_error) {
        return null;
    }
    if (
        parsed.origin !== origin
        || !parsed.pathname.startsWith("/api/sfml_stats/")
        || parsed.username
        || parsed.password
        || parsed.hash
    ) {
        return null;
    }
    return `${parsed.pathname}${parsed.search}`;
};

const sfmlHassApiPath = (value, origin = window.location.origin) => {
    const endpoint = sfmlAuthenticatedEndpoint(value, origin);
    return endpoint ? endpoint.slice("/api/".length) : null;
};

const sfmlApiErrorFromBody = (data, response) => {
    const errors = data && data.errors && typeof data.errors === "object" ? data.errors : null;
    const raw = data?.error;
    let code = typeof raw === "string"
        ? raw
        : String((raw && raw.code) || "");
    if (!code && errors) {
        const values = Object.values(errors);
        code = values.length ? String(values[0]) : "";
    }
    if (!code) code = "request_failed";
    const message = typeof raw === "string"
        ? raw
        : String((raw && raw.message) || (response ? `HTTP ${response.status}: ${response.statusText}` : "Anfrage fehlgeschlagen"));
    const error = new Error(message);
    error.code = code;
    error.body = data || {};
    error.errors = errors;
    if (errors) {
        error.field = Object.keys(errors)[0];
    } else if (raw && typeof raw === "object") {
        error.field = raw.field;
    }
    return error;
};

class SfmlParentHassApiClient {
    constructor(hostWindow = window) {
        this.hostWindow = hostWindow;
    }

    _authenticatedHass() {
        const host = this.hostWindow;
        if (host.parent === host || host.top !== host.parent) return null;

        try {
            const parent = host.parent;
            if (parent.location.origin !== host.location.origin) return null;
            const hass = parent.document.querySelector("home-assistant")?.hass;
            if (typeof hass?.callApi === "function") return hass;
        } catch (_error) {
            return null;
        }
        return null;
    }

    isAvailable() {
        return this._authenticatedHass() !== null;
    }

    async get(endpoint) {
        const path = sfmlHassApiPath(endpoint, this.hostWindow.location.origin);
        if (!path) throw new Error("Authenticated endpoint rejected");
        const hass = this._authenticatedHass();
        if (!hass) throw new Error("Home-Assistant-Panel-Anmeldung nicht verfügbar");
        return hass.callApi("GET", path);
    }

    async post(endpoint, payload) {
        const path = sfmlHassApiPath(endpoint, this.hostWindow.location.origin);
        if (!path) throw new Error("Authenticated endpoint rejected");
        const hass = this._authenticatedHass();
        if (!hass) throw new Error("Home-Assistant-Panel-Anmeldung nicht verfügbar");
        try {
            return await hass.callApi("POST", path, payload);
        } catch (error) {
            const body = error && (error.body || error.data);
            if (body && typeof body === "object") {
                throw sfmlApiErrorFromBody(body, { status: error.status, statusText: error.message });
            }
            throw error;
        }
    }

    async delete(endpoint) {
        const path = sfmlHassApiPath(endpoint, this.hostWindow.location.origin);
        if (!path) throw new Error("Authenticated endpoint rejected");
        const hass = this._authenticatedHass();
        if (!hass) throw new Error("Home-Assistant-Panel-Anmeldung nicht verfügbar");
        try {
            return await hass.callApi("DELETE", path);
        } catch (error) {
            const body = error && (error.body || error.data);
            if (body && typeof body === "object") {
                throw sfmlApiErrorFromBody(body, { status: error.status, statusText: error.message });
            }
            throw error;
        }
    }

    async postForm(endpoint, formData) {
        const path = sfmlHassApiPath(endpoint, this.hostWindow.location.origin);
        if (!path) throw new Error("Authenticated endpoint rejected");
        const hass = this._authenticatedHass();
        if (!hass) throw new Error("Home-Assistant-Panel-Anmeldung nicht verfügbar");
        if (typeof hass.fetchWithAuth !== "function") {
            throw new Error("form_upload_unavailable");
        }
        const response = await hass.fetchWithAuth(`/api/${path}`, {
            method: "POST",
            body: formData,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw sfmlApiErrorFromBody(data, response);
        }
        return data;
    }
}

class SfmlCompanionAuthClient {
    constructor(hostWindow = window) {
        this.hostWindow = hostWindow;
        this.pending = null;
    }

    isAvailable() {
        const host = this.hostWindow;
        if (host.top !== host) return false;
        return Boolean(
            host.externalAppV2
            || host.externalApp?.getExternalAuth
            || host.webkit?.messageHandlers?.getExternalAuth
        );
    }

    async getAccessToken() {
        if (!this.isAvailable()) return null;
        if (this.pending) return this.pending;

        this.pending = this._requestAccessToken();
        try {
            return await this.pending;
        } finally {
            this.pending = null;
        }
    }

    _requestAccessToken() {
        const host = this.hostWindow;
        return new Promise((resolve, reject) => {
            const previousCallback = host[SFML_EXTERNAL_AUTH_CALLBACK];
            let timer;

            const restoreCallback = () => {
                host.clearTimeout(timer);
                if (host[SFML_EXTERNAL_AUTH_CALLBACK] !== installedCallback) return;
                if (previousCallback === undefined) {
                    delete host[SFML_EXTERNAL_AUTH_CALLBACK];
                } else {
                    host[SFML_EXTERNAL_AUTH_CALLBACK] = previousCallback;
                }
            };

            const installedCallback = (success, result) => {
                restoreCallback();
                const token = success === true ? result?.access_token : null;
                if (typeof token === "string" && token.length > 0) {
                    resolve(token);
                    return;
                }
                reject(new Error("Home-Assistant-App-Anmeldung fehlgeschlagen"));
            };
            host[SFML_EXTERNAL_AUTH_CALLBACK] = installedCallback;
            timer = host.setTimeout(() => {
                restoreCallback();
                reject(new Error("Home-Assistant-App-Anmeldung nicht verfügbar"));
            }, SFML_EXTERNAL_AUTH_TIMEOUT_MS);

            const payload = { callback: SFML_EXTERNAL_AUTH_CALLBACK };
            try {
                if (host.externalAppV2) {
                    host.externalAppV2.postMessage(JSON.stringify({
                        type: "getExternalAuth",
                        payload,
                    }));
                } else if (host.externalApp?.getExternalAuth) {
                    host.externalApp.getExternalAuth(JSON.stringify(payload));
                } else {
                    host.webkit.messageHandlers.getExternalAuth.postMessage(payload);
                }
            } catch (error) {
                restoreCallback();
                reject(error);
            }
        });
    }
}

class SfmlAuthenticatedApiClient {
    constructor() {
        this.origin = window.location.origin;
        this.nonce = sfmlApiRandomId();
        this.pending = new Map();
        this.initialized = false;
        this._onMessage = this._handleMessage.bind(this);
        this.ready = new Promise((resolve, reject) => {
            this._resolveReady = resolve;
            this._rejectReady = reject;
        });
    }

    _mount() {
        if (this.iframe) return;
        const iframe = document.createElement("iframe");
        iframe.hidden = true;
        iframe.title = "Authentifizierte Home-Assistant-Verbindung";
        iframe.tabIndex = -1;
        iframe.setAttribute("aria-hidden", "true");
        iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
        iframe.src = SFML_API_BRIDGE_PATH;
        this.iframe = iframe;
        window.addEventListener("message", this._onMessage);
        document.body.append(iframe);
        this.readyTimer = window.setTimeout(() => {
            this._rejectReady(new Error("Home-Assistant-Anmeldung nicht verfügbar"));
        }, 10000);
    }

    _validEvent(event) {
        return event.origin === this.origin
            && event.source === this.iframe?.contentWindow
            && event.data?.protocol === SFML_API_BRIDGE_PROTOCOL;
    }

    _handleMessage(event) {
        if (!this._validEvent(event)) return;
        const message = event.data;
        if (message.type === "READY" && !this.initialized) {
            this.iframe.contentWindow.postMessage({
                protocol: SFML_API_BRIDGE_PROTOCOL,
                type: "INIT",
                nonce: this.nonce,
            }, this.origin);
            return;
        }
        if (message.type === "INITIALIZED" && message.nonce === this.nonce && !this.initialized) {
            this.initialized = true;
            window.clearTimeout(this.readyTimer);
            this._resolveReady();
            return;
        }
        if (message.type !== "RESPONSE" || message.nonce !== this.nonce) return;
        const pending = this.pending.get(message.requestId);
        if (!pending) return;
        this.pending.delete(message.requestId);
        window.clearTimeout(pending.timer);
        if (message.success === true) pending.resolve(message.data);
        else {
            const error = new Error(String(message.error?.message || "Anfrage fehlgeschlagen"));
            error.code = String(message.error?.code || "request_failed");
            pending.reject(error);
        }
    }

    async get(endpoint) {
        return this._request("GET", endpoint);
    }

    async post(endpoint, payload) {
        return this._request("POST", endpoint, payload, SFML_API_BRIDGE_POST_TIMEOUT_MS);
    }

    async delete(endpoint) {
        return this._request("DELETE", endpoint);
    }

    async postForm(endpoint, formData) {
        const fields = {};
        let fileBuffer = null;
        let fileName = "upload.csv";
        let fileType = "text/csv";
        for (const [key, value] of formData.entries()) {
            if (value instanceof File) {
                fileBuffer = await value.arrayBuffer();
                fileName = value.name || fileName;
                fileType = value.type || fileType;
            } else {
                fields[key] = String(value ?? "");
            }
        }
        return this._request("POST_FORM", endpoint, {
            fields,
            file: fileBuffer,
            fileName,
            fileType,
        }, SFML_API_BRIDGE_POST_TIMEOUT_MS);
    }

    async _request(type, endpoint, payload, timeoutMs = 15000) {
        this._mount();
        await this.ready;
        const requestId = sfmlApiRandomId();
        return new Promise((resolve, reject) => {
            const timer = window.setTimeout(() => {
                this.pending.delete(requestId);
                reject(new Error("Home-Assistant-Anfrage hat das Zeitlimit überschritten"));
            }, timeoutMs);
            this.pending.set(requestId, { resolve, reject, timer });
            const message = {
                protocol: SFML_API_BRIDGE_PROTOCOL,
                type,
                nonce: this.nonce,
                requestId,
                endpoint,
            };
            if (type === "POST") message.payload = payload ?? {};
            if (type === "POST_FORM") {
                message.fields = payload?.fields ?? {};
                message.file = payload?.file ?? null;
                message.fileName = payload?.fileName || "upload.csv";
                message.fileType = payload?.fileType || "text/csv";
            }
            this.iframe.contentWindow.postMessage(message, this.origin);
        });
    }
}

// API client with caching and deduplication
const SFMLApi = {
    cache: new Map(),
    pendingRequests: new Map(),
    defaultTTL: 30000, // 30 seconds
    generation: 0,
    correctionRevision: 0,

    bumpGeneration(revision) {
        this.generation += 1;
        this.cache.clear();
        this.pendingRequests.clear();
        this._observeRevision(revision);
    },

    _observeRevision(revision) {
        if (!Number.isSafeInteger(revision) || revision <= this.correctionRevision) return;
        this.correctionRevision = revision;
        for (const [key, entry] of this.cache) {
            if (!this.isCurrent(entry.data, this.generation)) this.cache.delete(key);
        }
    },

    isCurrent(data, generation) {
        const revision = data?.correction_revision;
        return generation === this.generation
            && (!Number.isSafeInteger(revision) || revision >= this.correctionRevision);
    },

    // Navigate the outermost same-origin HA window when STATS is iframed.
    navigateHa(path) {
        if (typeof path !== "string" || path.length === 0) {
            return false;
        }
        let topWindow = null;
        try {
            topWindow = window.top;
        } catch (_error) {
            topWindow = null;
        }
        try {
            if (topWindow && topWindow !== window && topWindow.location.origin === window.location.origin) {
                topWindow.history.pushState(null, "", path);
                topWindow.dispatchEvent(new CustomEvent("location-changed"));
                return true;
            }
        } catch (_error) {
            // Cross-origin top: fall through to assign on this window.
        }
        window.location.assign(path);
        return true;
    },

    async _getAuthenticated(endpoint) {
        const authenticatedEndpoint = sfmlAuthenticatedEndpoint(endpoint);
        if (!authenticatedEndpoint) {
            throw new Error("Authenticated endpoint rejected");
        }
        this.parentHassClient ??= new SfmlParentHassApiClient();
        if (this.parentHassClient.isAvailable()) {
            return this.parentHassClient.get(endpoint);
        }
        this.companionAuthClient ??= new SfmlCompanionAuthClient();
        const accessToken = await this.companionAuthClient.getAccessToken();
        if (accessToken) {
            const authenticatedResponse = await fetch(authenticatedEndpoint, {
                cache: "no-store",
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (!authenticatedResponse.ok) {
                throw new Error(
                    `HTTP ${authenticatedResponse.status}: ${authenticatedResponse.statusText}`
                );
            }
            return authenticatedResponse.json();
        }
        this.authenticatedClient ??= new SfmlAuthenticatedApiClient();
        return this.authenticatedClient.get(endpoint);
    },

    // Authenticated JSON write. Uses the same three transports as _getAuthenticated
    // and normalises failures to Error objects carrying the backend error code.
    async postAuthenticated(endpoint, payload = {}) {
        const authenticatedEndpoint = sfmlAuthenticatedEndpoint(endpoint);
        if (!authenticatedEndpoint) {
            throw new Error("Authenticated endpoint rejected");
        }
        try {
            this.parentHassClient ??= new SfmlParentHassApiClient();
            if (this.parentHassClient.isAvailable()) {
                return await this.parentHassClient.post(endpoint, payload);
            }
            this.companionAuthClient ??= new SfmlCompanionAuthClient();
            const accessToken = await this.companionAuthClient.getAccessToken();
            if (accessToken) {
                const response = await fetch(authenticatedEndpoint, {
                    method: "POST",
                    cache: "no-store",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload ?? {}),
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw sfmlApiErrorFromBody(data, response);
                }
                return data;
            }
            this.authenticatedClient ??= new SfmlAuthenticatedApiClient();
            return await this.authenticatedClient.post(endpoint, payload);
        } catch (error) {
            const body = error?.body?.error || error?.error;
            if (body && typeof body === "object" && !error.code) {
                const normalised = new Error(String(body.message || error.message || "Anfrage fehlgeschlagen"));
                normalised.code = String(body.code || "request_failed");
                normalised.field = body.field;
                throw normalised;
            }
            throw error;
        }
    },

    async deleteAuthenticated(endpoint) {
        const authenticatedEndpoint = sfmlAuthenticatedEndpoint(endpoint);
        if (!authenticatedEndpoint) {
            throw new Error("Authenticated endpoint rejected");
        }
        try {
            this.parentHassClient ??= new SfmlParentHassApiClient();
            if (this.parentHassClient.isAvailable()) {
                return await this.parentHassClient.delete(endpoint);
            }
            this.companionAuthClient ??= new SfmlCompanionAuthClient();
            const accessToken = await this.companionAuthClient.getAccessToken();
            if (accessToken) {
                const response = await fetch(authenticatedEndpoint, {
                    method: "DELETE",
                    cache: "no-store",
                    headers: { Authorization: `Bearer ${accessToken}` },
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw sfmlApiErrorFromBody(data, response);
                }
                return data;
            }
            this.authenticatedClient ??= new SfmlAuthenticatedApiClient();
            return await this.authenticatedClient.delete(endpoint);
        } catch (error) {
            const body = error?.body?.error || error?.error;
            if (body && typeof body === "object" && !error.code) {
                const normalised = new Error(String(body.message || error.message || "Anfrage fehlgeschlagen"));
                normalised.code = String(body.code || "request_failed");
                normalised.field = body.field;
                throw normalised;
            }
            throw error;
        }
    },

    async postAuthenticatedForm(endpoint, formData) {
        const authenticatedEndpoint = sfmlAuthenticatedEndpoint(endpoint);
        if (!authenticatedEndpoint) {
            throw new Error("Authenticated endpoint rejected");
        }
        try {
            this.parentHassClient ??= new SfmlParentHassApiClient();
            if (this.parentHassClient.isAvailable()) {
                return await this.parentHassClient.postForm(endpoint, formData);
            }
            this.companionAuthClient ??= new SfmlCompanionAuthClient();
            const accessToken = await this.companionAuthClient.getAccessToken();
            if (accessToken) {
                const response = await fetch(authenticatedEndpoint, {
                    method: "POST",
                    cache: "no-store",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                    },
                    body: formData,
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw sfmlApiErrorFromBody(data, response);
                }
                return data;
            }
            this.authenticatedClient ??= new SfmlAuthenticatedApiClient();
            return await this.authenticatedClient.postForm(endpoint, formData);
        } catch (error) {
            const body = error?.body?.error || error?.error;
            if (body && typeof body === "object" && !error.code) {
                const normalised = new Error(String(body.message || error.message || "Anfrage fehlgeschlagen"));
                normalised.code = String(body.code || "request_failed");
                normalised.field = body.field;
                throw normalised;
            }
            throw error;
        }
    },

    devGatedPath(endpoint) {
        const path = String(endpoint || "").split("?")[0];
        return SFML_DEV_GATED_PATHS.has(path);
    },

    _publishDevMode(active, expiresAt) {
        const state = { active: active === true, expires_at: expiresAt || null };
        this._devModeCached = { state, at: Date.now() };
        const target = window.sfmlDevState;
        if (target) {
            target.active = state.active;
            target.expires_at = state.expires_at;
            target.loaded = true;
        }
        return state;
    },

    async ensureDevMode(forceRefresh = false) {
        if (!forceRefresh && this._devModeCached && (Date.now() - this._devModeCached.at) < SFML_DEV_MODE_TTL_MS) {
            return this._devModeCached.state;
        }
        if (this._devModePromise) return this._devModePromise;
        const run = (async () => {
            try {
                const payload = await this.fetch("/api/sfml_stats/dev_mode", { forceRefresh: true, ttl: 0 });
                const data = payload && payload.data ? payload.data : (payload || {});
                return this._publishDevMode(data?.active === true, data?.expires_at || null);
            } catch (_error) {
                return this._publishDevMode(false, null);
            } finally {
                this._devModePromise = null;
            }
        })();
        this._devModePromise = run;
        return run;
    },

    async fetch(endpoint, options = {}) {
        const {
            ttl = this.defaultTTL,
            forceRefresh = false,
            authenticated = false,
        } = options;
        if (this.devGatedPath(endpoint)) {
            const state = await this.ensureDevMode(false);
            if (!state.active) return null;
        }
        if (authenticated && !sfmlAuthenticatedEndpoint(endpoint)) {
            throw new Error("Authenticated endpoint rejected");
        }
        const cacheKey = `${authenticated ? "authenticated" : "public"}:${endpoint}`;

        // Check cache first (unless force refresh)
        if (!forceRefresh && this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < ttl) {
                return cached.data;
            }
        }

        const generation = this.generation;
        const pending = this.pendingRequests.get(cacheKey);
        if (pending?.generation === generation) return pending.promise;

        const promise = this._read(endpoint, authenticated).then(data => {
            if (!this.isCurrent(data, generation)) {
                const error = new Error("Superseded by a correction");
                error.name = "AbortError";
                throw error;
            }
            this._observeRevision(data?.correction_revision);
            this.cache.set(cacheKey, { data, timestamp: Date.now() });
            return data;
        }).finally(() => {
            if (this.pendingRequests.get(cacheKey)?.promise === promise) {
                this.pendingRequests.delete(cacheKey);
            }
        });
        this.pendingRequests.set(cacheKey, { generation, promise });
        return promise;
    },

    async _read(endpoint, authenticated) {
        if (authenticated) return this._getAuthenticated(endpoint);
        // Only the in-memory cache may retain volatile Home Assistant snapshots.
        const response = await fetch(endpoint, { cache: "no-store", credentials: "same-origin" });
        if (response.status === 401) return this._getAuthenticated(endpoint);
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        return response.json();
    },

    // Convenience methods for common endpoints
    async getSummary(forceRefresh = false) {
        return this.fetch('/api/sfml_stats/summary', { forceRefresh });
    },

    async getSolar(days = 7, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/solar?days=${days}`, { forceRefresh });
    },

    async getPrices(days = 2, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/prices?days=${days}`, { forceRefresh });
    },

    async getEnergyFlow(forceRefresh = false) {
        return this.fetch('/api/sfml_stats/energy_flow', { forceRefresh });
    },

    async getStatistics(forceRefresh = false) {
        return this.fetch('/api/sfml_stats/statistics', { forceRefresh });
    },

    async getBilling(forceRefresh = false) {
        return this.fetch('/api/sfml_stats/billing', { forceRefresh });
    },

    async getPowerSourcesHistory(hours = 24, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/power_sources_history?hours=${hours}`, { forceRefresh, ttl: 60000 });
    },

    async getSolarHistory(days = 30, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/solar_history?days=${days}`, { forceRefresh, ttl: 300000 });
    },

    async getBatteryHistory(hours = 24, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/battery_history?hours=${hours}`, { forceRefresh, ttl: 60000 });
    },

    async getHouseHistory(hours = 24, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/house_history?hours=${hours}`, { forceRefresh, ttl: 60000 });
    },

    async getGridHistory(hours = 24, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/grid_history?hours=${hours}`, { forceRefresh, ttl: 60000 });
    },

    async getWeatherHistory(days = 7, includePartial = false, forceRefresh = false) {
        const partial = includePartial ? '&include_partial=true' : '';
        return this.fetch(`/api/sfml_stats/weather_history?days=${days}${partial}`, { forceRefresh, ttl: 300000 });
    },

    async getClothingRecommendation(forceRefresh = false) {
        return this.fetch('/api/sfml_stats/clothing_recommendation', { forceRefresh, ttl: 300000 });
    },

    async getForecastComparison(forceRefresh = false) {
        return this.fetch('/api/sfml_stats/forecast_comparison', { forceRefresh, ttl: 300000 });
    },

    async getShadowAnalytics(days = 30, forceRefresh = false) {
        return this.fetch(`/api/sfml_stats/shadow_analytics?days=${days}`, { forceRefresh, ttl: 300000 });
    },

    async createHelperSensor(sourceSensor, name, configKey) {
        const response = await fetch('/api/sfml_stats/create_helper_sensor', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ source_sensor: sourceSensor, name, config_key: configKey })
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${response.status}: ${response.statusText}`);
        }
        return response.json();
    },

    // Clear cache (useful for forcing refresh)
    clearCache(endpoint = null) {
        if (endpoint) {
            this.cache.delete(endpoint);
        } else {
            this.cache.clear();
        }
    }
};

// Export for global access
window.SFMLApi = SFMLApi;
