import { SearchIcon } from "../../icons";

interface SearchFieldProps {
  value?: string;
  onChange?: (value: string) => void;
}

export const SearchField = ({ value, onChange }: SearchFieldProps) => {
  return (
    <div className="p-4 text-white bg-gray-800 border-gray-700 border-b">
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          placeholder="Search or start new chat"
          className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 pl-10 placeholder-gray-300 text-sm"
        />
        <SearchIcon className="absolute left-3 top-2.5" />
      </div>
    </div>
  );
};
