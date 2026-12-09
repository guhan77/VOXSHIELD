import { HTMLAttributes, forwardRef } from 'react'

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'success' | 'warning' | 'error'
}

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  ({ value, max = 100, showLabel = false, size = 'md', variant = 'default', className = '', ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100)

    const variants = {
      default: 'bg-primary-blue',
      success: 'bg-success',
      warning: 'bg-warning',
      error: 'bg-error',
    }

    const sizes = {
      sm: 'h-1.5',
      md: 'h-2.5',
      lg: 'h-4',
    }

    const labelSizes = {
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base',
    }

    return (
      <div ref={ref} className={`w-full ${className}`} {...props}>
        <div className={`w-full bg-bg-primary rounded-full overflow-hidden ${sizes[size]}`}>
          <div
            className={`${variants[variant]} h-full rounded-full transition-all duration-300 ease-out`}
            style={{ width: `${percentage}%` }}
            role="progressbar"
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-label={showLabel ? `Progress: ${Math.round(percentage)}%` : undefined}
          />
        </div>
        {showLabel && (
          <div className={`mt-1.5 flex justify-between ${labelSizes[size]}`}>
            <span className="text-text-secondary">Progress</span>
            <span className="text-text-primary font-medium">{Math.round(percentage)}%</span>
          </div>
        )}
      </div>
    )
  }
)

Progress.displayName = 'Progress'

export interface CircularProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  size?: number
  strokeWidth?: number
  showValue?: boolean
  variant?: 'default' | 'success' | 'warning' | 'error'
}

export const CircularProgress = forwardRef<HTMLDivElement, CircularProgressProps>(
  ({ value, max = 100, size = 80, strokeWidth = 6, showValue = true, variant = 'default', className = '', ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100)
    const radius = (size - strokeWidth) / 2
    const circumference = 2 * Math.PI * radius
    const offset = circumference - (percentage / 100) * circumference

    const variants = {
      default: 'text-primary-blue',
      success: 'text-success',
      warning: 'text-warning',
      error: 'text-error',
    }

    return (
      <div
        ref={ref}
        className={`inline-flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
        {...props}
      >
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            className="text-border-color"
            strokeWidth={strokeWidth}
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
          <circle
            className={`${variants[variant]} transition-all duration-500 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
        </svg>
        {showValue && (
          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-text-primary">{Math.round(percentage)}%</span>
          </div>
        )}
      </div>
    )
  }
)

CircularProgress.displayName = 'CircularProgress'