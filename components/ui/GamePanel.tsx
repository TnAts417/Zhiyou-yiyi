import type {ReactNode} from 'react'
import styles from './ui.module.css'
export function GamePanel({title,children,actions,className=''}:{title?:ReactNode;children:ReactNode;actions?:ReactNode;className?:string}) {
  return <section className={`${styles.panel} ${className}`}>{title&&<h3 className={styles.panelTitle}>{title}</h3>}<div className={styles.panelBody}>{children}</div>{actions&&<footer className={styles.actions}>{actions}</footer>}</section>
}
