// small helper functions used in many components

// a field can be an id string or a populated object, this always gives the id
export const getId = (value) => {
  if (!value) {
    return "";
  }
  if (typeof value === "object") {
    return value._id;
  }
  return value;
};

// the other person in a one-to-one chat
export const getOtherMember = (chat, myId) => {
  for (const member of chat.members) {
    if (member._id !== myId) {
      return member;
    }
  }
  return null;
};

// group name, or the other person's name
export const getChatName = (chat, myId) => {
  if (chat.isGroup) {
    return chat.name;
  }
  const other = getOtherMember(chat, myId);
  if (other) {
    return other.name;
  }
  return "Deleted user";
};

// "10:45 AM"
export const formatTime = (dateString) => {
  return new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// "12 Mar, 10:45 AM"
export const formatDateTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString([], { day: "numeric", month: "short" }) + ", " + formatTime(dateString);
};

// "Today", "Yesterday" or "12 Mar 2025" (used for the date line between messages)
export const formatDay = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  return date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
};

// time in the chat list: "10:45 AM" for today, "Yesterday", or "12 Mar"
export const formatListTime = (dateString) => {
  const day = formatDay(dateString);
  if (day === "Today") {
    return formatTime(dateString);
  }
  if (day === "Yesterday") {
    return day;
  }
  return new Date(dateString).toLocaleDateString([], { day: "numeric", month: "short" });
};

// first letter of a name, shown in the round avatar
export const getInitial = (name) => {
  if (!name) {
    return "?";
  }
  return name.charAt(0).toUpperCase();
};

// pick a color from the name, so the same person always gets the same color
const AVATAR_COLORS = ["#e57373", "#64b5f6", "#4db6ac", "#ffb74d", "#ba68c8", "#7986cb", "#f06292", "#81c784"];

export const getAvatarColor = (name) => {
  if (!name) {
    return AVATAR_COLORS[0];
  }
  // turn the letters into one number (same name = same number)
  let total = 0;
  for (let i = 0; i < name.length; i++) {
    total = (total * 31 + name.charCodeAt(i)) % 1000;
  }
  return AVATAR_COLORS[total % AVATAR_COLORS.length];
};
