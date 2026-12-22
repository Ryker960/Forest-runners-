// CHIMPS RUNNERS — PlayFab Classic CloudScript (trusted server authority).
// Publish this file as the LIVE CloudScript revision. Never put the Title Secret Key in the browser.
var FOREST_RUNNERS_OWNER_ID = "SET_OWNER_PLAYFAB_ID";
var FOREST_RUNNERS_HEAD_ADMIN_IDS = [];
var FOREST_RUNNERS_MODERATOR_IDS = [];
var FOREST_RUNNERS_CURRENCY_CODE = "BC";
var FOREST_RUNNERS_MAX_CURRENCY_CHANGE = 1000000;
var FOREST_RUNNERS_MAX_BAN_HOURS = 87600;

function frText(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max); }
function frInt(v, min, max) { var n = Number(v); if (!isFinite(n) || Math.floor(n) !== n || n < min || n > max) throw "Invalid numeric value."; return n; }
function frInternal(id, key) {
  var r = server.GetUserInternalData({ PlayFabId: id, Keys: [key] });
  return r && r.Data && r.Data[key] ? r.Data[key].Value : null;
}
function frRole(id) {
  if (id === FOREST_RUNNERS_OWNER_ID && FOREST_RUNNERS_OWNER_ID !== "SET_OWNER_PLAYFAB_ID") return "owner";
  if (FOREST_RUNNERS_HEAD_ADMIN_IDS.indexOf(id) !== -1) return "head_admin";
  if (FOREST_RUNNERS_MODERATOR_IDS.indexOf(id) !== -1) return "moderator";
  var raw = frInternal(id, "FR_TempAdminRank");
  if (raw) {
    try {
      var temp = JSON.parse(raw);
      if (temp && Number(temp.expiresAt) > Date.now() && (temp.rank === "moderator" || temp.rank === "head_admin")) return temp.rank;
      server.UpdateUserInternalData({ PlayFabId: id, KeysToRemove: ["FR_TempAdminRank"] });
    } catch (e) {
      server.UpdateUserInternalData({ PlayFabId: id, KeysToRemove: ["FR_TempAdminRank"] });
    }
  }
  return "player";
}
function frTier(role) { return role === "owner" ? 3 : role === "head_admin" ? 2 : role === "moderator" ? 1 : 0; }
function frPermissions(role) {
  if (role === "owner") return ["moderation","vr_comfort","troll","economy","world","staff","data","audit","global"];
  if (role === "head_admin") return ["moderation","vr_comfort","troll","economy","world"];
  if (role === "moderator") return ["moderation","vr_comfort","spectate"];
  return [];
}
function frAudit(command, target, outcome, details) {
  var body = { actorPlayFabId: currentPlayerId, command: command, targetPlayFabId: target || "", outcome: outcome, details: details || {}, timestampUtc: new Date().toISOString(), titleId: script.titleId };
  try { server.WritePlayerEvent({ PlayFabId: currentPlayerId, EventName: "chimps_admin_command", Body: body }); } catch (e) { log.error("Audit event write failed", { message: String(e), command: command }); }
}
function frRateLimit() {
  var now = Date.now(), key = "FR_AdminRate";
  var raw = frInternal(currentPlayerId, key), state = null;
  try { state = raw ? JSON.parse(raw) : null; } catch (e) { state = null; }
  if (!state || now - Number(state.windowStart) >= 60000) state = { windowStart: now, count: 0 };
  state.count = Number(state.count || 0) + 1;
  if (state.count > 25) throw "Admin command rate limit exceeded. Wait one minute.";
  server.UpdateUserInternalData({ PlayFabId: currentPlayerId, Data: { FR_AdminRate: JSON.stringify(state) } });
}
function frRequire(minTier, command, target) {
  var role = frRole(currentPlayerId), tier = frTier(role);
  if (tier < minTier) {
    frAudit(command || "unknown", target || "", "denied", { requiredTier: minTier, actualRole: role });
    throw "Permission denied.";
  }
  return role;
}
function frTargetRole(target) { return frRole(target); }
function frSafeTarget(target) {
  target = frText(target, 64);
  if (!target || target.length < 10 || target === currentPlayerId) throw "Enter a valid target PlayFab ID (not yourself).";
  return target;
}
function frBan(target, hours, reason, permanent) {
  var targetRole = frTargetRole(target), actorRole = frRole(currentPlayerId);
  if (targetRole === "owner") throw "The Owner account is protected.";
  if (frTier(actorRole) <= frTier(targetRole)) throw "You cannot moderate an equal or higher rank.";
  var ban = { PlayFabId: target, Reason: reason };
  if (!permanent) ban.DurationInHours = hours;
  return server.BanUsers({ Bans: [ban] });
}
handlers.GetForestRunnersAdminBootstrap = function(args, context) {
  var role = frRole(currentPlayerId);
  return {
    authenticated: true,
    playFabId: currentPlayerId,
    role: role,
    tier: frTier(role),
    permissions: frPermissions(role),
    currencyCode: FOREST_RUNNERS_CURRENCY_CODE,
    supportedCommands: ["inspectPlayer","tempBan","permBan","addCurrency","setCurrency","setLevel","setRebirths","grantTempRank","revokeTempRank","wipePlayerData"]
  };
};
handlers.ExecuteForestRunnersAdminCommand = function(args, context) {
  args = args || {};
  var command = frText(args.command, 40), target = frText(args.targetPlayFabId, 64);
  frRateLimit();
  var actorRole = frRole(currentPlayerId), tier = frTier(actorRole), result = {};
  try {
    if (command === "inspectPlayer") {
      frRequire(1, command, target);
      if (!target) throw "Target PlayFab ID is required.";
      var info = server.GetUserAccountInfo({ PlayFabId: target });
      var inv = server.GetUserInventory({ PlayFabId: target });
      result = { targetPlayFabId: target, accountInfo: info.UserInfo || {}, currency: (inv.VirtualCurrency || {})[FOREST_RUNNERS_CURRENCY_CODE] || 0, currencyCode: FOREST_RUNNERS_CURRENCY_CODE };
    } else if (command === "tempBan" || command === "permBan") {
      frRequire(1, command, target); target = frSafeTarget(target);
      var reason = frText(args.reason || "CHIMPS RUNNERS moderation", 200);
      var hours = command === "tempBan" ? frInt(args.durationHours, 1, FOREST_RUNNERS_MAX_BAN_HOURS) : 0;
      result = frBan(target, hours, reason, command === "permBan");
    } else if (command === "addCurrency" || command === "setCurrency") {
      frRequire(2, command, target); target = frSafeTarget(target);
      var amount = frInt(args.amount, 0, FOREST_RUNNERS_MAX_CURRENCY_CHANGE);
      var inventory = server.GetUserInventory({ PlayFabId: target });
      var current = Number((inventory.VirtualCurrency || {})[FOREST_RUNNERS_CURRENCY_CODE] || 0);
      var delta = command === "setCurrency" ? amount - current : amount;
      if (delta > 0) server.AddUserVirtualCurrency({ PlayFabId: target, VirtualCurrency: FOREST_RUNNERS_CURRENCY_CODE, Amount: delta });
      if (delta < 0) server.SubtractUserVirtualCurrency({ PlayFabId: target, VirtualCurrency: FOREST_RUNNERS_CURRENCY_CODE, Amount: -delta });
      result = { targetPlayFabId: target, previous: current, current: command === "setCurrency" ? amount : current + amount, currencyCode: FOREST_RUNNERS_CURRENCY_CODE };
    } else if (command === "setLevel" || command === "setRebirths") {
      frRequire(2, command, target); target = frSafeTarget(target);
      var statValue = frInt(args.amount, 0, 1000000);
      var statName = command === "setLevel" ? "Level" : "Rebirths";
      server.UpdatePlayerStatistics({ PlayFabId: target, Statistics: [{ StatisticName: statName, Value: statValue }] });
      result = { targetPlayFabId: target, statistic: statName, value: statValue };
    } else if (command === "grantTempRank") {
      frRequire(3, command, target); target = frSafeTarget(target);
      var rank = frText(args.rank, 20);
      if (rank !== "moderator" && rank !== "head_admin") throw "Rank must be moderator or head_admin.";
      if (frTier(frTargetRole(target)) >= 3) throw "Cannot change the Owner rank.";
      var hoursRank = frInt(args.durationHours, 1, 720);
      server.UpdateUserInternalData({ PlayFabId: target, Data: { FR_TempAdminRank: JSON.stringify({ rank: rank, expiresAt: Date.now() + hoursRank * 3600000, grantedBy: currentPlayerId }) } });
      result = { targetPlayFabId: target, rank: rank, expiresInHours: hoursRank };
    } else if (command === "revokeTempRank") {
      frRequire(3, command, target); target = frSafeTarget(target);
      server.UpdateUserInternalData({ PlayFabId: target, KeysToRemove: ["FR_TempAdminRank"] });
      result = { targetPlayFabId: target, revoked: true };
    } else if (command === "wipePlayerData") {
      frRequire(3, command, target); target = frSafeTarget(target);
      if (frTargetRole(target) === "owner") throw "Cannot wipe the Owner account.";
      var publicData = server.GetUserData({ PlayFabId: target });
      var internalData = server.GetUserInternalData({ PlayFabId: target });
      var publicKeys = Object.keys(publicData.Data || {});
      var internalKeys = Object.keys(internalData.Data || {}).filter(function(k) { return k !== "FR_TempAdminRank" && k !== "FR_AdminRate"; });
      if (publicKeys.length) server.UpdateUserData({ PlayFabId: target, KeysToRemove: publicKeys });
      if (internalKeys.length) server.UpdateUserInternalData({ PlayFabId: target, KeysToRemove: internalKeys });
      result = { targetPlayFabId: target, publicKeysRemoved: publicKeys.length, internalKeysRemoved: internalKeys.length };
    } else {
      throw "Unknown or unsupported command.";
    }
    frAudit(command, target, "success", result);
    return { success: true, command: command, result: result, timestampUtc: new Date().toISOString() };
  } catch (e) {
    frAudit(command || "unknown", target, "failed", { message: String(e) });
    throw e;
  }
};
