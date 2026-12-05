import { calculateChart } from "../src/lib/astro-engine/calculations";
import { auditUserWearables } from "../src/lib/astro-engine/bio-wearable-audit-engine";

const chart = calculateChart("Rachna", "1994-04-11", "11:00", "Delhi");
const result = auditUserWearables(chart, [
  { id: "1", item: "silver", location: "wrist_right" },
  { id: "2", item: "silver", location: "finger_little" },
  { id: "3", item: "diamond_opal", location: "finger_ring" }
]);
console.log("Keys:", Object.keys(result));
for (const item of result.itemsAudited) {
  console.log(item.item, item.location, item.severity, item.badgeText);
  console.log("  mech:", item.astrologicalMechanism);
}

