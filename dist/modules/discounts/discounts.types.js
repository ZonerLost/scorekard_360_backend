"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.membershipLevelOrder = void 0;
exports.isUnlockedForTier = isUnlockedForTier;
exports.membershipLevelOrder = {
    free: 0,
    paid: 1,
    vip: 2,
};
function isUnlockedForTier(userTier, requiredTier) {
    return exports.membershipLevelOrder[userTier] >= exports.membershipLevelOrder[requiredTier];
}
