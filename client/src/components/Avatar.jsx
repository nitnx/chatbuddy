import { getAvatarColor, getInitial } from "../utils";
import Icon from "./Icon";

// round picture with the first letter of the name
// isGroup shows a group icon, online shows a green dot
function Avatar({ name, isGroup, online, small }) {
  let className = "avatar";
  let iconSize = 24;
  if (small) {
    className = "avatar small";
    iconSize = 18;
  }

  return (
    <div className={className} style={{ background: getAvatarColor(name) }}>
      {isGroup ? <Icon name="group" size={iconSize} /> : getInitial(name)}
      {online && <span className="online-dot"></span>}
    </div>
  );
}

export default Avatar;
