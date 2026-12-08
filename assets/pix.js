/* LinksVi — PIX "copia e cola" (BR Code estático, padrão EMV do Banco Central).
 * window.LinksViPix.payload({ key, type, name, city, amount, txid }) → texto para o QR / copiar.
 * O QR com só a chave escrita não é lido como pagamento pela maioria dos bancos;
 * este formato é o mesmo dos QR de maquininha e já leva o valor preenchido. */
(function () {
  'use strict';
  var TYPES = { cpf: 'CPF', cnpj: 'CNPJ', telefone: 'Celular', email: 'E-mail', aleatoria: 'Chave aleatória' };

  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  // Só letras sem acento, números e espaço (o padrão não aceita outros caracteres nesses campos)
  function plain(s, max) {
    var t = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
      .replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    return t.slice(0, max).trim();
  }
  // Escreve a chave do jeito que o PIX espera
  function normalizeKey(type, key) {
    var k = String(key || '').trim();
    if (type === 'cpf' || type === 'cnpj') return digits(k);
    if (type === 'telefone') {
      var d = digits(k);
      if (d.length === 10 || d.length === 11) d = '55' + d;
      return d ? '+' + d : '';
    }
    return k.toLowerCase();
  }
  // '' = ok; senão a mensagem do problema
  function validate(type, key) {
    var k = normalizeKey(type, key);
    if (!k) return 'Digite a chave PIX.';
    if (!TYPES[type]) return 'Escolha o tipo da chave.';
    if (type === 'cpf' && k.length !== 11) return 'O CPF precisa ter 11 números.';
    if (type === 'cnpj' && k.length !== 14) return 'O CNPJ precisa ter 14 números.';
    if (type === 'telefone' && !/^\+55\d{10,11}$/.test(k)) return 'Celular com DDD, ex.: (11) 90000-0000.';
    if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k)) return 'E-mail inválido.';
    if (type === 'aleatoria' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(k)) return 'A chave aleatória tem 32 letras e números, com traços.';
    return '';
  }
  function field(id, value) {
    var v = String(value);
    var len = v.length;
    return id + (len < 10 ? '0' : '') + len + v;
  }
  // CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no fim do código
  function crc16(str) {
    var crc = 0xffff;
    var bytes = unescape(encodeURIComponent(str));
    for (var i = 0; i < bytes.length; i++) {
      crc ^= bytes.charCodeAt(i) << 8;
      for (var b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return ('0000' + crc.toString(16).toUpperCase()).slice(-4);
  }
  function payload(o) {
    o = o || {};
    var key = normalizeKey(o.type, o.key);
    if (!key) return '';
    var txid = String(o.txid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
    var amount = +o.amount;
    var s = field('00', '01') +
      field('26', field('00', 'br.gov.bcb.pix') + field('01', key)) +
      field('52', '0000') +
      field('53', '986') +
      (amount > 0 ? field('54', amount.toFixed(2)) : '') +
      field('58', 'BR') +
      field('59', plain(o.name, 25) || 'RECEBEDOR') +
      field('60', plain(o.city, 15) || 'BRASIL') +
      field('62', field('05', txid)) +
      '6304';
    return s + crc16(s);
  }
  window.LinksViPix = { TYPES: TYPES, normalizeKey: normalizeKey, validate: validate, payload: payload, crc16: crc16 };
})();
