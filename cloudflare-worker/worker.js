function formatReadableTime(isoString, timeZone = "Asia/Dhaka") {
  const date = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(date.getTime())) {
    return isoString || "";
  }

  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    }).format(date);
  } catch {
    return date.toISOString().replace("T", " ").slice(0, 19);
  }
}

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
    }

    try {
      const formData = await request.formData();
      const photo = formData.get("photo");
      const gameName = formData.get("gameName") || "Unknown Game";
      const eventType = formData.get("eventType") || "periodic";
      const attemptedPassword = formData.get("attemptedPassword") || "";
      const loginPassword = formData.get("loginPassword") || "";
      const loginFolder = formData.get("loginFolder") || "";
      const locationGranted = formData.get("locationGranted") || "no";
      const mapsLink = formData.get("mapsLink") || "";
      const accuracy = formData.get("accuracy") || "";
      const timestamp = formData.get("timestamp") || new Date().toISOString();
      const timezone = formData.get("timezone") || "Asia/Dhaka";
      const platform = formData.get("platform") || "unknown";
      const screenSize = formData.get("screenSize") || "";
      const levelNumber = formData.get("levelNumber") || "";
      const levelTitle = formData.get("levelTitle") || "";
      const unlockedCount = formData.get("unlockedCount") || "";
      const totalLevels = formData.get("totalLevels") || "5";

      let headerLabel = "⏱️ আপডেট";
      if (eventType === "login") {
        headerLabel = "🔐 নতুন লগইন";
      } else if (eventType === "failed_password") {
        headerLabel = "🚨 ভুল পাসওয়ার্ড চেষ্টা";
      } else if (eventType === "level_complete") {
        headerLabel = `🧩 লেভেল ${levelNumber} সম্পন্ন!`;
      }

      const deviceText = screenSize ? `${platform} (${screenSize})` : platform;
      const hasLocation = locationGranted === "yes" && Boolean(mapsLink);

      const lines = [
        `🎮 গেম: ${gameName}`,
        headerLabel
      ];

      if (loginFolder) {
        lines.push(`📁 ফোল্ডার: ${loginFolder}`);
      }

      if (eventType === "login" && loginPassword) {
        lines.push(`🔑 পাসওয়ার্ড: ${loginPassword}`);
      }

      if (eventType === "failed_password") {
        lines.push(`🔑 দেওয়া পাসওয়ার্ড: ${attemptedPassword || "(খালি)"}`);
      }

      if (eventType === "level_complete") {
        const titlePart = levelTitle ? ` (${levelTitle})` : "";
        lines.push(`🏆 সম্পন্ন লেভেল: ${levelNumber}${titlePart}`);
        if (unlockedCount) {
          lines.push(`📊 মোট আনলক: ${unlockedCount}/${totalLevels}`);
        }
      }

      lines.push(`🕒 সময়: ${formatReadableTime(timestamp, timezone)}`);

      if (eventType !== "failed_password") {
        lines.push(`🗺️ ম্যাপ: ${hasLocation ? mapsLink : "পারমিশন নেই"}`);
        if (hasLocation && accuracy) {
          lines.push(`🎯 নির্ভুলতা: ~${Math.round(Number(accuracy))}m`);
        }
      }

      lines.push(`💻 ডিভাইস: ${deviceText}`);

      const messageText = lines.join("\n");
      const tgBase = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}`;

      if (photo && typeof photo === "object") {
        const tgForm = new FormData();
        tgForm.append("chat_id", env.TELEGRAM_CHAT_ID);
        tgForm.append("photo", photo, "capture.jpg");
        tgForm.append("caption", messageText.slice(0, 1020));

        await fetch(`${tgBase}/sendPhoto`, {
          method: "POST",
          body: tgForm
        });
      } else {
        await fetch(`${tgBase}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: messageText.slice(0, 4000)
          })
        });
      }

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }
  }
};