#!/usr/bin/env node
/**
 * Imports factual birth data (name, date, time, place, lat/lon, tz, roddenRating, adb_link)
 * from Astro-Databank XML export files into src/data/astroBank.json.
 * Filters strictly for Rodden Rating AA and A by default, and deduplicates by normalized name + birthDate.
 *
 * Usage:
 *   node scripts/import-adb-xml.mjs /path/to/adb_export.xml [--ratings=AA,A] [--dry-run]
 */

import { calendarDay, validClock, sourceGender, researchRating } from "../src/lib/astro-bank-quality.mjs";
import fs from "fs";
import path from "path";

const args = process.argv.slice(2);
const xmlPaths = args.filter((a) => !a.startsWith("--"));
const dryRun = args.includes("--dry-run");
const ratingsArg = args.find((a) => a.startsWith("--ratings="));
const allowedRatings = new Set(
  (ratingsArg ? ratingsArg.split("=")[1] : "AA,A")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
);

if (xmlPaths.length === 0) {
  console.error("Usage: node scripts/import-adb-xml.mjs <file.xml> [--ratings=AA,A] [--dry-run]");
  process.exit(1);
}

function decodeXml(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractTag(block, tag) {
  const rx = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(rx);
  return m ? decodeXml(m[1].trim()) : "";
}

function extractAttr(block, tag, attr) {
  const rx = new RegExp(`<${tag}\\s+[^>]*\\b${attr}="([^"]*)"`, "i");
  const m = block.match(rx);
  return m ? decodeXml(m[1].trim()) : "";
}

function parseCoord(raw, isLat) {
  // Format: "36n37" or "6w21" or "48n46" or "9e11"
  const m = raw.toLowerCase().match(/^(\d+)([nsew])(\d+)$/);
  if (!m) return null;
  const deg = parseInt(m[1], 10);
  const dir = m[2];
  const min = parseInt(m[3], 10);
  if (min >= 60 || deg + min / 60 > (isLat ? 90 : 180) ||
      !(isLat ? "ns" : "ew").includes(dir)) return null;
  let val = deg + min / 60;
  if ((isLat && dir === "s") || (!isLat && dir === "w")) val = -val;
  return Math.round(val * 10000) / 10000;
}

function parseTimezoneOffset(stmerid, lon) {
  // Examples: "h1e" -> +1, "h5w" -> -5, "h5e30" -> +5.5, "m9e11" -> LMT from lon
  if (stmerid) {
    const hMatch = stmerid.toLowerCase().match(/^h(\d+)([ew])(\d+)?$/);
    if (hMatch) {
      const hrs = parseInt(hMatch[1], 10);
      const mins = hMatch[3] ? parseInt(hMatch[3], 10) : 0;
      if (mins >= 60) return NaN;
      const sign = hMatch[2] === "w" ? -1 : 1;
      return Math.round(sign * (hrs + mins / 60) * 100) / 100;
    }
  }
  if (typeof lon === "number") {
    return Math.round((lon / 15) * 100) / 100;
  }
  return 0;
}

function normalizeCountry(raw) {
  return (raw || "global")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function inferCategory(block) {
  const catMatches = [...block.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)];
  for (const m of catMatches) {
    const text = decodeXml(m[1]).toLowerCase();
    if (text.includes("actor") || text.includes("actress")) return "actor";
    if (text.includes("politician") || text.includes("president") || text.includes("prime minister")) return "politician";
    if (text.includes("science") || text.includes("physicist") || text.includes("mathematician")) return "scientist";
    if (text.includes("sport") || text.includes("cricket") || text.includes("football")) return "sports";
    if (text.includes("music") || text.includes("singer")) return "musician";
    if (text.includes("writer") || text.includes("author")) return "writer";
    if (text.includes("business") || text.includes("entrepreneur")) return "businessperson";
  }
  return "public_figure";
}

const astroBankPath = path.join(process.cwd(), "src", "data", "astroBank.json");
const existing = JSON.parse(fs.readFileSync(astroBankPath, "utf8"));

const indexMap = new Map();
existing.forEach((entry, idx) => {
  const key = `${(entry.name || "").toLowerCase().trim()}|${entry.birthDate || ""}`;
  indexMap.set(key, idx);
});

let totalParsed = 0;
let added = 0;
let updated = 0;

for (const xmlPath of xmlPaths) {
  const xml = fs.readFileSync(xmlPath, "utf8");
  const entryRegex = /<adb_entry\b[^>]*>[\s\S]*?<\/adb_entry>/gi;
  let match;

  while ((match = entryRegex.exec(xml)) !== null) {
    totalParsed += 1;
    const block = match[0];
    const rating = extractTag(block, "roddenrating").toUpperCase();
    if (!allowedRatings.has(rating)) continue;

    const name = extractTag(block, "sflname") || extractTag(block, "name");
    const rawDate = extractTag(block, "sbdate").replace(/\//g, "-");
    const rawTime = extractTag(block, "sbtime");
    if (!name || !calendarDay(rawDate) || !validClock(rawTime)) continue;
    const gender = sourceGender(extractTag(block, "gender"));

    const place = extractTag(block, "place");
    const countryRaw = extractTag(block, "country");
    const lat = parseCoord(extractAttr(block, "place", "slati"), true);
    const lon = parseCoord(extractAttr(block, "place", "slong"), false);
    if (lat === null || lon === null) continue;

    const stmerid = extractAttr(block, "sbtime", "stmerid");
    const tz = parseTimezoneOffset(stmerid, lon);
    if (!Number.isFinite(tz) || tz < -12 || tz > 14) continue;
    const adbLink = extractTag(block, "adb_link");

    const record = {
      name,
      country: normalizeCountry(countryRaw),
      category: inferCategory(block),
      birthDate: rawDate,
      birthTime: rawTime.length === 5 ? `${rawTime}:00` : rawTime,
      birthPlace: place ? `${place}, ${countryRaw}` : countryRaw,
      latitude: lat,
      longitude: lon,
      tz,
      roddenRating: rating,
      ...(gender ? { gender } : {}),
      birthTimeConfirmed: true,
      tzEstimated: !/^h\d+[ew]\d*$/i.test(stmerid),
      ...(adbLink ? { sourceCitation: adbLink } : {}),
    };

    const key = `${name.toLowerCase().trim()}|${rawDate}`;
    if (indexMap.has(key)) {
      const idx = indexMap.get(key);
      const previous = existing[idx];
      // A rating belongs to the actual birth data, not just a matching name/date.
      if (previous.birthTime === record.birthTime && previous.tz === tz &&
          previous.latitude === lat && previous.longitude === lon) {
        let changed = false;
        if (gender && !previous.gender) {
          previous.gender = gender;
          changed = true;
        }
        if (researchRating(previous) === "Unverified" && adbLink) {
          Object.assign(previous, { roddenRating: rating, sourceCitation: adbLink,
            birthTimeConfirmed: true, tzEstimated: record.tzEstimated });
          changed = true;
        }
        if (changed) updated += 1;
      }
    } else {
      indexMap.set(key, existing.length);
      existing.push(record);
      added += 1;
    }
  }
}

console.log(
  JSON.stringify({ totalParsed, added, updated, totalEntries: existing.length, dryRun }, null, 2)
);

if (!dryRun && (added > 0 || updated > 0)) {
  fs.writeFileSync(astroBankPath, JSON.stringify(existing, null, 2) + "\n", "utf8");
}
