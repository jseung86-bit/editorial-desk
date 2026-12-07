// Slack 발송 헬퍼. notify.js가 만든 Telegram용 HTML 메시지를 Slack mrkdwn으로
// 바꿔 Incoming Webhook으로 보낸다. 웹훅 URL 자체가 채널을 결정한다.

/** Telegram HTML(<a>, <b>, <i> + 엔티티) → Slack mrkdwn.
 *  Slack은 &, <, > 세 문자만 이스케이프를 요구하므로 그 셋은 그대로 두고
 *  따옴표 엔티티만 되돌린다. */
export function htmlToSlackMrkdwn(html) {
  return String(html)
    .replace(/<a\s+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, url, text) =>
      `<${slackUrl(url)}|${text.replace(/\|/g, "｜")}>`)
    .replace(/<\/?b>/gi, "*")
    .replace(/<\/?i>/gi, "_")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** href 속 URL을 Slack 링크용으로: &amp; 복원, 링크를 끊는 문자는 퍼센트 인코딩. */
function slackUrl(url) {
  return url
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "%22")
    .replace(/&lt;/g, "%3C")
    .replace(/&gt;/g, "%3E")
    .replace(/\|/g, "%7C");
}

/** Incoming Webhook으로 메시지 1건 발송. 성공 여부만 반환하고 던지지 않는다. */
export async function sendSlack(webhookUrl, text, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, unfurl_links: false, unfurl_media: false }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.warn(`[notify] Slack HTTP ${res.status}: ${detail.slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`[notify] Slack fetch failed: ${err.message}`);
    return false;
  }
}
