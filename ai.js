/* Единая точка обращения к ИИ: aiAsk(prompt) -> текст ответа. */
async function aiAsk(prompt) {
  const cfg = window.AI_CONFIG || {};
  const key = (cfg.key || "").trim();

  if (key) {
    let res;
    try {
      res = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
        body: JSON.stringify({ model: cfg.model || "openai", temperature: 0.2, messages: [{ role: "user", content: prompt }] }),
      });
    } catch (e) {
      throw new Error("нет соединения с сервисом — проверь интернет");
    }
    if (res.status === 401 || res.status === 403) throw new Error("ключ не принят сервисом (" + res.status + ") — проверь ключ в ai-config.js");
    if (res.status === 402 || res.status === 429) throw new Error("исчерпан лимит запросов (" + res.status + ") — попробуй позже");
    if (!res.ok) throw new Error("сервис недоступен (" + res.status + ")");
    const data = await res.json().catch(() => null);
    const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!text) throw new Error("сервис вернул пустой ответ");
    return text;
  }

  // Без ключа — старый бесплатный адрес (может не работать)
  let res;
  try {
    res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai&json=true&private=true`);
  } catch (e) {
    throw new Error("нет соединения с сервисом — проверь интернет");
  }
  if (res.status === 404 || res.status === 410 || res.status === 301 || res.status === 308) {
    throw new Error("старый бесплатный адрес pollinations больше не отвечает (" + res.status + "). Нужен бесплатный ключ — инструкция в файле ai-config.js");
  }
  if (!res.ok) throw new Error("сервис недоступен (" + res.status + ")");
  return res.text();
}
