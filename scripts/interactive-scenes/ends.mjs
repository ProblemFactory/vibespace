// The program is ended from outside while a permission stands and our call is held.
const ends = (signal) => ({
  model: () => [{ tool: 'Bash', input: { command: 'touch e.txt && echo ran-e', description: 'Make it' } }],
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await a.ask('go'); await a.until(a.dialog, 'the dialog'); await a.rest();
    a.signalProgram(signal); await a.gone(); a.holds('it is gone', a.exit() !== null); a.holds('its record is gone', a.record() === null); a.holds('it closed our call', a.came('PermissionRequest')[0].by === 'program');
  },
});
export const hup = ends('SIGHUP'), term = ends('SIGTERM');
export default hup;
