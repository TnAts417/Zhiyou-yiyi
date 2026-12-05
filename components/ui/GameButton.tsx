import type {ButtonHTMLAttributes} from 'react'
import styles from './ui.module.css'
export function GameButton({variant='secondary',selected=false,loading=false,className='',disabled,children,...props}:ButtonHTMLAttributes<HTMLButtonElement> & {variant?:'primary'|'secondary'|'quiet'|'action';selected?:boolean;loading?:boolean}) {
  return <button type="button" {...props} disabled={disabled||loading} aria-busy={loading||undefined} aria-pressed={selected||undefined}
    className={`${styles.button} ${className}`} data-variant={variant} data-selected={selected}>{loading ? '处理中…' : children}</button>
}
