'use strict';

// Permanently disabled compatibility stub. Do not add credentials, account IDs,
// role inputs or database writes here. Owner activation must use a valid
// activation code through activationService.
exports.main = async function () {
  return { ok: false, code: 'AUTHORIZATION_DISABLED', message: '后台硬授权入口已停用' };
};
