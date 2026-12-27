// One refused value in our settings: a page stands before the start, none of our calls come, and a typed message goes into its list.
export default {
  settings: { permissions: { defaultMode: 'noSuchMode' }, teammateMode: 7 },
  async drive(a) {
    await a.until(a.dialog, 'the page'); await a.rest(); a.snap('start'); await a.type('hello'); a.key('enter'); await a.rest(); a.snap('hello'); a.holds('no call came', a.calls.length === 0 && a.reqs.length === 0);
  },
};
