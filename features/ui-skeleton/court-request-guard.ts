export type CourtRequestTicket={id:string;epoch:number;controller:AbortController};
/** A session-wide fence; revoked callbacks cannot commit to a newer game or phase. */
export class CourtRequestGuard {
  private epoch=0;
  private active:CourtRequestTicket|null=null;
  private onBusy:(busy:boolean)=>void;
  constructor(onBusy:(busy:boolean)=>void=()=>{}){this.onBusy=onBusy}
  get busy(){return this.active!==null}
  begin(id:string):CourtRequestTicket|null {
    if(this.active)return null;
    const ticket={id,epoch:this.epoch,controller:new AbortController()};this.active=ticket;this.onBusy(true);return ticket;
  }
  accepts(ticket:CourtRequestTicket){return this.active===ticket&&ticket.epoch===this.epoch&&!ticket.controller.signal.aborted}
  finish(ticket:CourtRequestTicket){if(this.active===ticket){this.active=null;this.onBusy(false)}}
  cancel(){const active=this.active;this.active=null;this.epoch++;active?.controller.abort();if(active)this.onBusy(false)}
}
