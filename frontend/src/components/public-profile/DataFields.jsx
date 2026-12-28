import { User } from "lucide-react";
import CopyField from "./CopyField";

const DataFields = ({ username, email, onCopy }) => (
  <div className="space-y-4 mb-8">
    {/* Username Field */}
    <CopyField
      label="Username"
      value={username}
      icon={<User className="w-4 h-4" />}
      onCopy={onCopy}
    />

    {/* Email Field */}
    <CopyField
      label="Email Address"
      value={email}
      icon={<span className="text-xs font-bold">@</span>}
      onCopy={onCopy}
      truncate
    />
  </div>
);

export default DataFields;
