import test from "node:test";
import assert from "node:assert/strict";
import {
  generateXmasToken,
  generateFotmobClientHeader,
} from "../src/integrations/fotmob/token.js";

test("generateXmasToken returns a decodable token bound to the request path", () => {
  const requestPath = "/api/data/matchDetails?matchId=123";
  const token = generateXmasToken(requestPath, 0);
  const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));

  assert.equal(decoded.body.url, requestPath);
  assert.equal(typeof decoded.body.code, "number");
  assert.match(decoded.signature, /^[0-9A-F]{32}$/);
});

test("generateXmasToken applies the supplied clock offset", () => {
  const before = Date.now();
  const token = generateXmasToken("/api/data/teams", 60_000);
  const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));

  assert.ok(decoded.body.code >= before + 60_000);
  assert.ok(decoded.body.code <= Date.now() + 60_000);
});

test("generateFotmobClientHeader returns an uppercase MD5 hex string", () => {
  const header = generateFotmobClientHeader();

  assert.match(header, /^[0-9A-F]{32}$/);
});
