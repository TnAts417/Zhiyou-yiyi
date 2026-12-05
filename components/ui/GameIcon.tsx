import {Emblem} from '../Opening'
const names = {press:'talk',objection:'scale',present:'folder',investigate:'search',back:'flip',continue:'play',close:'close',book:'book'} as const
export type GameIconName = keyof typeof names
/** Reuses the project's existing SVG paths. Decorative; icon-only buttons must provide aria-label. */
export function GameIcon({name,size=20}:{name:GameIconName;size?:number}) {return <Emblem name={names[name]} size={size}/>}
