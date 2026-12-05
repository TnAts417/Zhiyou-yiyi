import Link from 'next/link'
import type {ReactNode} from 'react'
import {GameTheme,StatusTag} from '../ui'
import styles from './dev.module.css'
export function DevLayout({title,description,children}:{title:string;description:string;children:ReactNode}) {
  return <GameTheme className={styles.page}><header className={styles.header}><div><Link href="/">知有异议</Link><h1>{title}</h1><p>{description}</p></div><div><StatusTag tone="demo">开发演示 · 不连接 API</StatusTag><nav aria-label="视觉开发导航"><Link href="/dev/ui">UI Gallery</Link><Link href="/dev/scenes">场景工作台</Link><Link href="/dev/effects">特殊演出</Link></nav></div></header>{children}</GameTheme>
}
