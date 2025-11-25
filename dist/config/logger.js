"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
/* super simple wrapper, replace with pino later if you want */
exports.logger = {
    info: (...args) => console.log("[INFO]", ...args),
    error: (...args) => console.error("[ERROR]", ...args),
};
