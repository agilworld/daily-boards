import { cn } from '../../utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = ({ className, type, ...props }: InputProps) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-md border-2 border-neutral-300 bg-white px-3 py-2 text-sm',
        'placeholder:text-neutral-400',
        'focus:border-accent-500 focus:ring-accent-500/20 focus:ring-2 focus:outline-none',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
};
