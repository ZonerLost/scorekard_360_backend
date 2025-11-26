"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.membershipLevelOrder = void 0;
exports.canAccessTier = canAccessTier;
/**
 * Simple mapping to compare MembershipTier levels
 */
exports.membershipLevelOrder = {
    free: 0,
    paid: 1,
    vip: 2,
};
function canAccessTier(userTier, requiredTier) {
    return exports.membershipLevelOrder[userTier] >= exports.membershipLevelOrder[requiredTier];
}
