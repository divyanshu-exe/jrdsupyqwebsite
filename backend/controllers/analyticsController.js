const SiteVisit = require("../models/SiteVisit");
const Paper = require("../models/Paper");

const BOT_UA_REGEX = /bot|crawl|spider|slurp|headless|uptimerobot|cron-job|render|curl|wget|python-requests|go-http-client/i;

/**
 * Returns YYYY-MM-DD in Asia/Kolkata timezone for today minus `offsetDays`.
 */
function getIstDateString(offsetDays = 0) {
    const target = new Date(Date.now() - offsetDays * 86400000);
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(target);
}

function isLikelyBot(userAgent) {
    return BOT_UA_REGEX.test(userAgent || "");
}

// ==========================================
// RECORD SITE VISIT (Public, bot-filtered)
// ==========================================
const recordVisit = async (req, res) => {
    try {
        if (isLikelyBot(req.headers["user-agent"])) {
            return res.status(204).end();
        }

        const today = getIstDateString(0);

        await Promise.all([
            SiteVisit.findOneAndUpdate(
                { date: today },
                { $inc: { visits: 1 } },
                { upsert: true }
            ),
            SiteVisit.findOneAndUpdate(
                { date: "all_time" },
                { $inc: { visits: 1 } },
                { upsert: true }
            ),
        ]);

        res.status(200).json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// ==========================================
// ADMIN ANALYTICS SUMMARY (JWT Protected)
// ==========================================
const getAnalyticsSummary = async (req, res) => {
    try {
        const last7Dates = [6, 5, 4, 3, 2, 1, 0].map((d) => getIstDateString(d));
        const today = last7Dates[last7Dates.length - 1];

        const [visitDocs, paperAgg, topPapers] = await Promise.all([
            SiteVisit.find({ date: { $in: ["all_time", ...last7Dates] } }).lean(),
            Paper.aggregate([
                {
                    $group: {
                        _id: null,
                        totalViews: { $sum: { $ifNull: ["$views", 0] } },
                        totalDownloads: { $sum: { $ifNull: ["$downloads", 0] } },
                    },
                },
            ]),
            Paper.find()
                .select("subject course semester year paperCode views downloads")
                .sort({ downloads: -1, views: -1, createdAt: -1 })
                .limit(5)
                .lean(),
        ]);

        const visitMap = new Map(visitDocs.map((doc) => [doc.date, doc.visits || 0]));
        const totalVisits = visitMap.get("all_time") || 0;
        const todayVisits = visitMap.get(today) || 0;
        const last7Days = last7Dates.map((date) => ({
            date,
            visits: visitMap.get(date) || 0,
        }));

        const aggRow = paperAgg[0] || {};

        res.json({
            totalVisits,
            todayVisits,
            last7Days,
            totalViews: aggRow.totalViews || 0,
            totalDownloads: aggRow.totalDownloads || 0,
            topPapers: topPapers.map((p) => ({
                ...p,
                views: p.views || 0,
                downloads: p.downloads || 0,
            })),
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    recordVisit,
    getAnalyticsSummary,
    isLikelyBot,
};
