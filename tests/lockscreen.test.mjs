// Só a tela do alarme pode aparecer sobre a tela bloqueada; o app principal e a notificação de água não.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const fonte = fs.readFileSync('setup-android.cjs', 'utf8');
const trecho = (ini, fim) => fonte.slice(fonte.indexOf(ini), fonte.indexOf(fim, fonte.indexOf(ini)));

const main = trecho('public class MainActivity extends BridgeActivity', 'saveOpenTarget(getIntent());');
assert.ok(!/setShowWhenLocked|setTurnScreenOn|FLAG_SHOW_WHEN_LOCKED|FLAG_TURN_SCREEN_ON/.test(main), 'MainActivity não pode aparecer sobre a tela bloqueada');
assert.ok(main.includes('FLAG_KEEP_SCREEN_ON'), 'MainActivity mantém a tela acesa com o app aberto');

const agua = trecho('public class HydrationFloatingReceiver', 'const alarmActivityCode');
assert.ok(!agua.includes('setFullScreenIntent'), 'notificação de água não pode abrir em tela cheia');

const alarme = trecho('public class AlarmActivity extends Activity', 'public class AlarmForegroundService');
assert.ok(alarme.includes('setShowWhenLocked(true)'), 'a tela do alarme precisa continuar sobre o bloqueio');
assert.ok(fonte.includes('android:name=\\".AlarmActivity\\"') || fonte.includes('android:name=".AlarmActivity"'), 'AlarmActivity declarada no manifesto');
assert.ok(/<activity android:name=\\?".AlarmActivity\\?"[^']*android:showWhenLocked=\\?"true\\?"/.test(fonte), 'AlarmActivity com showWhenLocked no manifesto');
console.log('lockscreen: ok');
