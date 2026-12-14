import { openPostgresStore } from '../../dist/postgres/index.js';
import { startExternalWorker } from '../../dist/index.js';
import { httpCase } from './routed-http.mjs';

const store=openPostgresStore(process.env.T3_DATABASE_URL),scope=JSON.parse(process.env.T3_SCOPE);
const c=httpCase(process.env.T3_CASE,process.env.T3_PROVIDER,process.env.T3_MODE);
const instrumented={...store,invokeRoutedExternalOperation:async(...args)=>{
  const result=await store.invokeRoutedExternalOperation(...args);
  if(process.env.T3_MODE==='saved-result' && result.state==='succeeded'){
    process.send?.({kind:'result-saved'});
    await new Promise(resolve=>process.once('message',resolve));
  }
  return result;
}};
const worker=startExternalWorker({store:instrumented,scope,profile:c.profile,workerId:'process-external',timeoutMs:1000,
  leaseMs:300,heartbeatMs:50,pollMs:10,concurrency:1,onError:error=>process.send?.({kind:'worker-error',code:error.code??error.name})});
process.on('message',async message=>{if(message?.kind==='stop'){await worker.stop();await store.close();process.send?.({kind:'stopped'});process.disconnect();}});
process.send?.({kind:'started'});
