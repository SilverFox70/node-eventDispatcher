import { routedCase } from './routed-case.mjs';
import { sha } from './external-profile.mjs';
import { prepareDurableProfile } from '../../dist/index.js';

export function httpCase(name,origin,mode='normal') {
  const c=routedCase(name);
  c.options.identity.serviceProfileDigest=sha({origin});
  c.options.externalAdapters['external@1']={...c.options.externalAdapters['external@1'],
    send:async(request,signal)=>{
      if(mode==='permit-gap'){
        process.send?.({kind:'before-http'});
        await new Promise((resolve,reject)=>{if(signal.aborted)reject(signal.reason);else signal.addEventListener('abort',()=>reject(signal.reason),{once:true});});
      }
      const response=await fetch(origin+'/effect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(request),signal});
      return response.json();
    },
    readEvidence:async binding=>{
      const response=await fetch(origin+'/evidence?fingerprint='+binding.fingerprint),found=await response.json();
      return found.present?{kind:'succeeded',binding,evidenceRef:'http-'+binding.fingerprint,value:found.value}:
        {kind:'inconclusive',binding,evidenceRef:'http-absent',reason:'ABSENT',reviewAfterMs:1000};
    },
  };
  c.profile=prepareDurableProfile(c.options);return c;
}
