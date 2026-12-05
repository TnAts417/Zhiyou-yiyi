import type {ReactNode} from 'react'
import styles from './ui.module.css'
export function StatusTag({children,tone='neutral'}:{children:ReactNode;tone?:'neutral'|'demo'|'active'|'paused'|'error'}) {return <span className={styles.tag} data-tone={tone}>{children}</span>}
