import {
  API_BASE_URL,
  clearAuthToken,
  errorMessage,
  getAuthToken,
} from "@/services/api";

export const MAX_AVATAR_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSION = /\.(jpe?g|png|webp)$/i;
const AVATAR_KEYS = [
  "userPic",
  "avatar",
  "avatarUrl",
  "profileImage",
  "profileImageUrl",
  "profilePicture",
  "profilePic",
  "picture",
  "imageUrl",
];

/** Frontend-only guard for a better UX; the backend still validates type and size. */
export const validateProfileImage = (file) => {
  if (!file) return { ok: false, message: "Please choose an image to upload." };
  const typeOk = ALLOWED_TYPES.includes(String(file.type || "").toLowerCase());
  const extensionOk = ALLOWED_EXTENSION.test(String(file.name || ""));
  if (!typeOk && !extensionOk)
    return { ok: false, message: "Only JPG, PNG and WEBP images are allowed" };
  if (file.size > MAX_AVATAR_SIZE)
    return { ok: false, message: "Image size must be less than 8MB" };
  return { ok: true };
};

/** Normalize backend avatar paths (e.g. "/uploads/x.png") against the API origin. */
const resolveUrl = (src) => {
  if (!src || typeof src !== "string") return "";

  if (/^(https?:|data:|blob:|\/\/)/i.test(src)) {
    return src;
  }

  try {
    const base = new URL(API_BASE_URL, window.location.origin);

    // add uploads prefix for backend stored paths
    if (!src.startsWith("/uploads")) {
      src = `/uploads/${src}`;
    }

    return new URL(src, base.origin).href;
  } catch {
    return src;
  }
};

/** Pull the profile image URL out of a user object regardless of the backend's key name. */
export const userAvatarUrl = (user) => {
  if (!user || typeof user !== "object") return "";
  for (const key of AVATAR_KEYS) {
    const value = user[key];
    if (typeof value === "string" && value.trim())
      return resolveUrl(value.trim());
  }
  return "";
};

const extractAvatar = (response) => {
  if (!response || typeof response !== "object") return "";
  const direct = userAvatarUrl(response);
  if (direct) return direct;
  const nested = response.user || response.data?.user || response.data;
  return nested && typeof nested === "object" ? userAvatarUrl(nested) : "";
};

/** Make sure the avatar URL carries a `?v=` version so the browser never serves a cached (304) old image. */
const withVersion = (src) =>
  /[?&]v=/.test(src) ? src : `${src}${src.includes("?") ? "&" : "?"}v=${Date.now()}`;

/**
 * Merge a profile update (e.g. the websocket `change_profile` payload
 * { avatar: 'avatars/<id>.webp?v=21' }) into the user object.
 * userAvatarUrl() checks several keys in order (userPic first), so any older
 * avatar key is dropped — otherwise the stale one would win over the new avatar.
 */
export const mergeProfileUpdate = (user, data) => {
  const next = { ...(user || {}), ...(data || {}) };
  const incoming = AVATAR_KEYS.map((k) => data?.[k]).find(
    (v) => typeof v === "string" && v.trim(),
  );
  if (incoming) {
    AVATAR_KEYS.forEach((k) => delete next[k]);
    next.avatar = withVersion(incoming.trim());
  }
  return next;
};

/** Merge the uploaded avatar into the current user object without a full /me round-trip. */
export const applyAvatarToUser = (user, response) => {
  const avatar = extractAvatar(response);
  if (!avatar) return user;
  const embedded = response?.user || response?.data?.user || response?.data;
  if (embedded && typeof embedded === "object" && embedded !== user)
    return mergeProfileUpdate(embedded, { avatar });
  return mergeProfileUpdate(user, { avatar });
};

export const formatFileSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

/**
 * Upload the authenticated user's profile image.
 * Sends `avatar` as a multipart/form-data field to PATCH /user/me/upload/profile.
 * XMLHttpRequest is used so real upload progress can be reported; auth handling
 * (token, credentials, 401 cleanup) mirrors the shared API client.
 */
export const uploadProfileImage = (file, onProgress) =>
  new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("avatar", file);

    const xhr = new XMLHttpRequest();
    xhr.open("PATCH", `${API_BASE_URL}/user/me/upload/profile`);
    xhr.withCredentials = true;
    const token = getAuthToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = xhr.responseText;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }
      if (xhr.status === 401 || xhr.status === 403) clearAuthToken();
      const error = new Error(
        errorMessage(data, `Upload failed (${xhr.status})`),
      );
      error.status = xhr.status;
      error.data = data;
      reject(error);
    };
    xhr.onerror = () =>
      reject(new Error("Network error. Check your connection and try again."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    xhr.send(form);
  });

export const userApi = {
  uploadProfileImage,
  validateProfileImage,
  userAvatarUrl,
  applyAvatarToUser,
  mergeProfileUpdate,
};
export default userApi;
