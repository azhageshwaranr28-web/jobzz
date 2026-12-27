const indianPlaces = [
  "india", "bengaluru", "bangalore", "hyderabad", "chennai", "mumbai", "pune", "noida",
  "gurugram", "gurgaon", "new delhi", "delhi", "kolkata", "ahmedabad", "jaipur",
  "coimbatore", "kochi", "lucknow", "indore", "chandigarh", "visakhapatnam", "vizag",
  "surat", "nashik", "madurai", "thiruvananthapuram", "trivandrum", "bhubaneswar",
  "patna", "dehradun", "guwahati", "andhra pradesh", "arunachal pradesh", "assam",
  "bihar", "chhattisgarh", "goa", "gujarat", "haryana", "himachal pradesh", "jharkhand",
  "karnataka", "kerala", "madhya pradesh", "maharashtra", "manipur", "meghalaya",
  "mizoram", "nagaland", "odisha", "punjab", "rajasthan", "sikkim", "tamil nadu",
  "telangana", "tripura", "uttar pradesh", "uttarakhand", "west bengal", "andaman",
  "dadra", "daman", "diu", "lakshadweep", "puducherry",
];

const placePatterns = indianPlaces.map((place) => ({
  place,
  regex: new RegExp(`\\b${place.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
}));

/** Best-effort classification for feed locations that omit the country. */
export function isIndiaLocation(value: string) {
  return placePatterns.some(({ regex }) => regex.test(value));
}
