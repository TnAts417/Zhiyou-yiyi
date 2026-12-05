import type {HTMLAttributes} from 'react'
import '../../styles/game-tokens.css'
export function GameTheme({className='',...props}:HTMLAttributes<HTMLDivElement>) {return <div className={`game-theme ${className}`} {...props}/>}
