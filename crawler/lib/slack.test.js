import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlToSlackMrkdwn, sendSlack } from "./slack.js";

test("converts a link to Slack <url|text> form", () => {
  const result = htmlToSlackMrkdwn('<a href="https://example.com/a">Title</a>');

  assert.equal(result, "<https://example.com/a|Title>");
});

test("converts bold and italic tags to mrkdwn markers", () => {
  const result = htmlToSlackMrkdwn("<b>◆ 조선일보</b>\n<i>17 editorials</i>");

  assert.equal(result, "*◆ 조선일보*\n_17 editorials_");
});

test("decodes quotes but keeps &, <, > escaped as Slack requires", () => {
  const result = htmlToSlackMrkdwn("Q&amp;A &lt;tag&gt; &quot;quote&quot; it&#39;s");

  assert.equal(result, "Q&amp;A &lt;tag&gt; \"quote\" it's");
});

test("restores & in link URLs and encodes pipe so it cannot split the link", () => {
  const result = htmlToSlackMrkdwn('<a href="https://example.com/?a=1&amp;b=2|3">T</a>');

  assert.equal(result, "<https://example.com/?a=1&b=2%7C3|T>");
});

test("replaces pipe in link text so it cannot break the link", () => {
  const result = htmlToSlackMrkdwn('<a href="https://example.com">A | B</a>');

  assert.equal(result, "<https://example.com|A ｜ B>");
});

test("returns empty string for empty input", () => {
  assert.equal(htmlToSlackMrkdwn(""), "");
});

test("sendSlack posts text as JSON and returns true on HTTP 200", async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, text: async () => "ok" };
  };

  const ok = await sendSlack("https://hooks.slack.test/x", "hello", fakeFetch);

  assert.equal(ok, true);
  assert.equal(calls[0].url, "https://hooks.slack.test/x");
  assert.equal(JSON.parse(calls[0].init.body).text, "hello");
});

test("sendSlack returns false on non-2xx response", async () => {
  const fakeFetch = async () => ({ ok: false, status: 404, text: async () => "no_service" });

  const ok = await sendSlack("https://hooks.slack.test/x", "hello", fakeFetch);

  assert.equal(ok, false);
});

test("sendSlack returns false when fetch throws", async () => {
  const fakeFetch = async () => { throw new Error("network down"); };

  const ok = await sendSlack("https://hooks.slack.test/x", "hello", fakeFetch);

  assert.equal(ok, false);
});
