import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Op1ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "active" | "ghost";
  label?: string;
  icon?: React.ReactNode;
}

export function Op1Button({ 
  children, 
  className, 
  variant = "default", 
  label,
  icon,
  ...props 
}: Op1ButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.95, y: 1 }}
      className={cn(
        "relative flex flex-col items-center justify-center w-12 h-12 rounded-full font-bold transition-colors",
        "border-2",
        variant === "default" && "bg-[#444] border-[#333] text-gray-300 hover:bg-[#555] shadow-[0_3px_0_0_rgba(0,0,0,0.5)]",
        variant === "active" && "bg-op-orange border-orange-700 text-white shadow-[0_3px_0_0_rgba(160,50,0,1)]",
        variant === "ghost" && "bg-transparent border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5",
        className
      )}
      {...props}
    >
      {icon}
      {label && <span className="text-[9px] uppercase mt-0.5">{label}</span>}
      {children}
    </motion.button>
  );
}
