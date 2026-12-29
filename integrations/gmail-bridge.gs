// MIMETIC: run instalar once from the intended Gmail account.
// Set MIMETIC_MAIL_SECRET in Apps Script > Project Settings > Script Properties.
// This script never needs to be deployed as a public web app.
const MIMETIC_ORIGIN = 'https://mimetic-production.up.railway.app';
function instalar() {
  const secret = PropertiesService.getScriptProperties().getProperty('MIMETIC_MAIL_SECRET');
  if (!secret || secret.length < 32) throw new Error('Configura MIMETIC_MAIL_SECRET en las propiedades del proyecto.');
  for (const trigger of ScriptApp.getProjectTriggers()) {
    if (trigger.getHandlerFunction() === 'enviarAccesos') ScriptApp.deleteTrigger(trigger);
  }
  ScriptApp.newTrigger('enviarAccesos').timeBased().everyMinutes(1).create();
  enviarAccesos();
}
function enviarAccesos() {
  const lock=LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const secret=PropertiesService.getScriptProperties().getProperty('MIMETIC_MAIL_SECRET');
    if (!secret || secret.length < 32) throw new Error('Clave no configurada.');
    const limit=Math.min(5,MailApp.getRemainingDailyQuota());
    for (let i=0;i<limit;i++) {
      const r=UrlFetchApp.fetch(MIMETIC_ORIGIN+'/api/mail/claim',{
        method:'post',headers:{Authorization:'Bearer '+secret},contentType:'application/json',payload:'{}',
        muteHttpExceptions:true,followRedirects:false
      });
      if(r.getResponseCode()!==200) throw new Error('MIMETIC no disponible: '+r.getResponseCode());
      const job=JSON.parse(r.getContentText()).job;
      if (!job) break;
      // Do not write emails, token links or secrets to logs.
      MailApp.sendEmail({to:job.to,subject:job.subject,body:job.body,name:'MIMETIC — Música Inhumana'});
    }
  } finally {lock.releaseLock();}
}
