/** What both boards have in common. */
export const shared: Record<string, string> = {
  // Everything that isn't a machine: header, lists, dialogs
  '--ink': '#17142b',
  '--ink-raised': '#2a2644',
  '--paper': '#f7e0b0',
  '--accent': '#ffae2e',

  '--cable-0': '#f09bbd',
  '--cable-1': '#5cc4ae',
  '--cable-2': '#f3c862',
  '--cable-3': '#f08a5a',
};

/**
 * What the panels that haven't been rebuilt yet (task 13) read. One plain dark
 * panel that stands clear on either board. Delete this with the last of them.
 */
export const oldPanels: Record<string, string> = {
  '--panel-bg': '#2b2740',
  '--panel-bg-solid': '#2b2740',
  '--panel-border': '2px solid #17142b',
  '--panel-border-color': '#56506f',
  '--panel-radius': '10px',
  '--panel-shadow': 'inset 0 0 0 2px #8b8fa1',
  '--control-radius': '4px',
  '--knob-body': 'radial-gradient(circle at 36% 34%, #6d6880 0%, #3a3550 55%, #1d1930 100%)',
  '--knob-indicator': '#f3c862',
  '--knob-track': '#6d6788',
  '--knob-size': '48px',
  '--port-fill': '#17142b',
  '--port-stroke': '#8b8fa1',
  '--port-glow': '#f3c862',
  '--label-font': "'Jost Variable', 'Futura', sans-serif",
  '--label-color': '#e6dcc4',
  '--label-size': '11px',
  '--signal-color': '#f3c862',
  '--module-title-color': '#f7e0b0',
  '--module-title-font': "'Jost Variable', 'Futura', sans-serif",
  '--spore-stroke': '#c98bb0',
  '--spore-glow': '#f09bbd',
};
