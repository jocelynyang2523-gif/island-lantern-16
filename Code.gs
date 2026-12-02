const keyPrefix = 'lantern16:';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function response_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function total_(store) {
  return store.getKeys().filter(function(key) { return key.indexOf(keyPrefix) === 0; }).length;
}

function doGet() {
  return response_({total: total_(PropertiesService.getScriptProperties())});
}

function doPost(event) {
  const guest = event && event.parameter && event.parameter.guest;
  if (typeof guest !== 'string' || !uuid.test(guest)) return response_({error: 'invalid_guest'});
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return response_({error: 'retry'});
  try {
    const store = PropertiesService.getScriptProperties();
    const key = keyPrefix + guest;
    if (!store.getProperty(key)) store.setProperty(key, '1');
    return response_({total: total_(store)});
  } finally {
    lock.releaseLock();
  }
}
