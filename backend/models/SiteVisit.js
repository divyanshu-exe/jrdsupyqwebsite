const mongoose = require("mongoose");

/**
 * Tracks daily website visits (by IST YYYY-MM-DD key) and cumulative "all_time" visits.
 */
const siteVisitSchema = new mongoose.Schema(
    {
        date: {
            type: String,
            required: true,
            unique: true,
        },
        visits: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("SiteVisit", siteVisitSchema);
