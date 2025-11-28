export default async function handler(req, res) {
  try {
    const SLACK_TOKEN = process.env.SLACK_BOT_TOKEN;

    if (!SLACK_TOKEN) {
      return res.status(500).json({ error: "Missing Slack bot token" });
    }

    // 1. Get channels the bot can access
    const channelsRes = await fetch("https://slack.com/api/conversations.list", {
      headers: {
        Authorization: `Bearer ${SLACK_TOKEN}`,
      },
    });

    const channelsData = await channelsRes.json();

    if (!channelsData.ok) {
      return res.status(500).json({ error: "Slack channels.list error", details: channelsData });
    }

    const channels = channelsData.channels || [];
    let allMessages = [];

    // 2. Loop through channels and fetch message history
    for (const channel of channels) {
      const historyRes = await fetch(
        `https://slack.com/api/conversations.history?channel=${channel.id}`,
        {
          headers: {
            Authorization: `Bearer ${SLACK_TOKEN}`,
          },
        }
      );

      const historyData = await historyRes.json();

      if (historyData.ok && historyData.messages) {
        allMessages.push(
          ...historyData.messages.map((m) => ({
            text: m.text,
            user: m.user,
            ts: m.ts,
            channel: channel.name,
          }))
        );
      }
    }

    res.status(200).json({
      success: true,
      count: allMessages.length,
      messages: allMessages,
    });

  } catch (err) {
    console.error("Sync error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
}