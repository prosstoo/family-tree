'use strict';
(async function openFamily(){
  const notice = document.getElementById('notice');
  const code = location.hash.slice(1);
  window.addEventListener('hashchange', () => location.reload());
  if (!code) return;
  if (!/^[\w-]{43}$/.test(code)) {
    notice.textContent = 'Ссылка неполная. Скопируйте её целиком и откройте снова.';
    return;
  }
  notice.textContent = 'Открываем семейное древо…';
  const unpack = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const pack = bytes => {
    let chunks = [];
    for (let i=0; i<bytes.length; i+=8192) chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
    return btoa(chunks.join(''));
  };
  try {
    const raw = unpack(code.replaceAll('-','+').replaceAll('_','/')+'=');
    const key = await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt','encrypt']);
    const utf8 = new TextEncoder();
    const decode = async (bytes, domain) => {
      const params = {name:'AES-GCM',iv:bytes.slice(0,12),additionalData:utf8.encode(domain)};
      const plain = await crypto.subtle.decrypt(params,key,bytes.slice(12));
      return new TextDecoder().decode(plain);
    };
    const res = await fetch('./family.bin',{cache:'no-cache',credentials:'omit'});
    if (!res.ok) throw Error('download');
    const data = JSON.parse(await decode(new Uint8Array(await res.arrayBuffer()),'snapshot-v1'));
    const slot = 'family-map:v1:'+data.slot;
    let saved = null, blocked = false, revision = 0;
    try {
      const prior = localStorage.getItem(slot);
      if (prior) {
        saved = await decode(unpack(prior),'changes-v1');
        JSON.parse(saved);
      }
    } catch {blocked = true}
    const vault = {
      saved,
      async save(value) {
        if(blocked) throw Error('Storage unavailable');
        const id = ++revision;
        if(value === this.saved) return;
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cipher = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode('changes-v1')},key,utf8.encode(value));
        if(id !== revision) return;
        const bytes = new Uint8Array(12+cipher.byteLength);
        bytes.set(iv);bytes.set(new Uint8Array(cipher),12);
        localStorage.setItem(slot,pack(bytes));
        this.saved = value;
      }
    };
    for (let field of ['data','research']) {
      document.getElementById(field).textContent = JSON.stringify(data[field]).replaceAll('<','\\u003c');
    }
    startApp(vault);
    document.getElementById('locked').remove();
  } catch(e) {
    notice.textContent = e.name === 'OperationError'
      ? 'Не удалось открыть древо. Проверьте, что у вас полная актуальная ссылка.'
      : 'Не удалось загрузить древо. Обновите страницу в современном браузере с доступом к интернету.';
  }
})();
