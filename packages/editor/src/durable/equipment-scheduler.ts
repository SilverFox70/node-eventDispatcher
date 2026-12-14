/** One active read plus one replaceable latest request; abort never grants a second slot. */
export class EquipmentReadScheduler {
  private active: AbortController | undefined;
  private queued: ((signal:AbortSignal)=>Promise<void>) | undefined;
  private closed=false;
  replace(read:(signal:AbortSignal)=>Promise<void>,interrupt=true) {
    if(this.closed||(!interrupt&&this.queued))return;
    this.queued=read;
    if(this.active){if(interrupt)this.active.abort();}else this.start();
  }
  private start() {
    const read=this.queued;if(!read||this.closed)return;
    this.queued=undefined;const controller=new AbortController();this.active=controller;
    const timer=setTimeout(()=>controller.abort(new DOMException('Read timed out','TimeoutError')),5000);
    void read(controller.signal).catch(()=>{}).finally(()=>{
      clearTimeout(timer);this.active=undefined;this.start();
    });
  }
  interrupt(){this.queued=undefined;this.active?.abort();}
  close(){this.closed=true;this.interrupt();}
}
