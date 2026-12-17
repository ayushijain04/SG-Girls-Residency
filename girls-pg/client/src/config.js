// Change these to your PG's real details. They are used across the whole site.
export const PG = {
  name: "Shri Gopachal Girls PG",
  tagline: "A safe, comfortable home for students and working women",
  phone: "+91 9826325521",
  whatsapp: "919826325521", // country code + number, no + or spaces
  email: "hello@yourpg.com",
  address: "17-c, new Chandra Nagar near Mangal Nursing Home Ravi Nagar,Lashkar Gwalior [MP]",
  mapEmbedUrl:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3579.45025783638!2d78.16951347519925!3d26.214555727070138!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3976c69dc10550eb%3A0xb3766a562c937bb7!2sNew%20Saket%20Nager%2C%20Ravi%20Nagar%2C%20Lashkar%2C%20Gwalior%2C%20Madhya%20Pradesh!5e0!3m2!1sen!2sin!4v1796293890955!5m2!1sen!2sin", // only the src="..." link from Google Maps "Embed a map"
};

export const FACILITIES = [
  { title: "Wi-Fi", text: "Fast internet in every room" },
  { title: "Homely food", text: "Lunch and dinner included" },
  { title: "24/7 security", text: "CCTV and a gated entrance with female warden" },
  { title: "Laundry", text: "Washing machine on terrace" },
  { title: "Power backup", text: "No interruptions for study or work" },
  { title: "Housekeeping", text: "Daily cleaning of common areas" },
  { title: "Water", text: "Pure RO drinking water in water cooler on every floor"},
  { title: "Lift", text: "Lift facilities are provided for a limited use"}
];

// Facilities that every room has. Shown on each room's page.
export const ROOM_FACILITIES = ["Wi-Fi", "Bed with mattress and box", "Wardrobe", "Study table","Chair", "Fan and lights", "Power backup"];

// Single sharing = the double-sharing rent x 2, plus this extra amount
export const SINGLE_SHARING_EXTRA = 500;

// Photos allowed per room (the server enforces the same limit)
export const MAX_PHOTOS = 4;
