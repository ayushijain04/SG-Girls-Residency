import jwt from "jsonwebtoken";

// Any logged-in user. Sets req.user = { id, role }
export default function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in first" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Session expired. Please log in again" });
  }
}

export function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Owner access only" });
  next();
}

export function residentOnly(req, res, next) {
  if (req.user?.role !== "resident") return res.status(403).json({ message: "Residents only" });
  next();
}
