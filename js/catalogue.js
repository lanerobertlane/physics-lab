// The list of every tool on the home page. Set `href` once a tool is built;
// tools without one show as "coming soon".
// Flags: ks3, gcse, po (GCSE Physics only, not Combined), ht (has Higher-tier content), rp (required practical),
// rpPo (the required practical is GCSE Physics only, though the rest of the tool is on Combined too).
// also: other topics the tool is listed under as well, e.g. also: ['space'].
// paper: which exam paper a topic is on, 1 or 2 (the same for GCSE Physics and Combined Science). Chemistry is on
// both, so each chemistry tool has its own, and Transformers is [1, 2]:
// Paper 1 (4.2.4.3), and Paper 2 for GCSE Physics only (4.7.3.4). Topics with no paper, such as Skills & reference, are for both papers.

const TOPICS = [
  // Physics sections in AQA specification order, then Chemistry, then Skills & reference at the bottom
  { id: 'energy', name: 'Energy', ref: 'AQA 4.1', paper: 1, colour: '--t-energy' },
  { id: 'electricity', name: 'Electricity', ref: 'AQA 4.2', paper: 1, colour: '--t-electricity' },
  { id: 'particles', name: 'Particle model of matter', ref: 'AQA 4.3', paper: 1, colour: '--t-particles' },
  { id: 'atomic', name: 'Atomic structure', ref: 'AQA 4.4', paper: 1, colour: '--t-atomic' },
  { id: 'forces', name: 'Forces', ref: 'AQA 4.5', paper: 2, colour: '--t-forces' },
  { id: 'waves', name: 'Waves', ref: 'AQA 4.6', paper: 2, colour: '--t-waves' },
  { id: 'magnetism', name: 'Magnetism & electromagnetism', ref: 'AQA 4.7', paper: 2, colour: '--t-magnetism' },
  { id: 'space', name: 'Space physics', ref: 'AQA 4.8', paper: 2, colour: '--t-space' },
  { id: 'chemistry', name: 'Chemistry', ref: 'AQA Chemistry 4.1, 4.2, 4.4–4.6', colour: '--t-chemistry' },
  { id: 'reference', name: 'Skills & reference', ref: '', colour: '--t-reference' },
];

const TOOLS = [
  // Each section is in AQA specification order. KS3-only tools go just before the GCSE tool they lead into.
  // Forces
  // 4.5.1 Forces and their interactions
  { topic: 'forces', icon: 'contact', name: 'Contact & non-contact forces', href: 'tools/contact-forces.html', gcse: true, ks3: true,
    desc: 'See all seven contact and non-contact forces, and the pair of forces each one makes on two objects.' },
  { topic: 'forces', also: ['space'], icon: 'weight', name: 'Weight on other planets', href: 'tools/weight.html', gcse: true, ks3: true,
    desc: 'Hang masses on a newtonmeter on the Moon, Mars or Jupiter and plot weight against mass. Find g for a mystery planet from the gradient.' },
  { topic: 'forces', icon: 'resultant', name: 'Resultant forces', href: 'tools/resultant-forces.html', ks3: true, gcse: true, ht: true,
    desc: 'Put forces on an object, find the resultant and watch it accelerate. Includes scale drawings.' },
  { topic: 'forces', icon: 'freebody', name: 'Free body diagrams', href: 'tools/free-body.html', gcse: true, ht: true,
    desc: 'See the forces on a car, a lift, a skydiver, a football and a sledge. Drag the arrows and watch the motion change.' },
  { topic: 'forces', icon: 'resultant', name: 'Resolving forces', href: 'tools/resultant-forces.html#t=resolve', gcse: true, ht: true,
    desc: 'Split a force into two components at right angles with a scale drawing: any force, a sledge pulled by a rope, and a box on a slope.' },
  // 4.5.2 Work done
  { topic: 'forces', icon: 'resultant', name: 'Work done', href: 'tools/work.html', gcse: true, ks3: true,
    desc: 'Push a box across different surfaces and lift loads, and see where the energy goes: W = F s.' },
  // 4.5.3 Elasticity
  { topic: 'forces', icon: 'spring', name: "Springs & Hooke's law", href: 'tools/springs.html', gcse: true, ks3: true, rp: true,
    desc: 'Stretch or compress a spring with masses, plot force against extension and find the spring constant.' },
  // 4.5.4 Moments, levers and gears
  { topic: 'forces', icon: 'lever', name: 'Moments', href: 'tools/moments.html', gcse: true, po: true, ks3: true,
    desc: 'Hang weights on a beam and balance it using the principle of moments.' },
  { topic: 'forces', icon: 'gear', name: 'Levers & gears', href: 'tools/levers.html', gcse: true, ks3: true, po: true,
    desc: 'See how levers and gears pass on the turning effect of a force.' },
  // 4.5.5 Pressure
  { topic: 'forces', icon: 'pressure', name: 'Pressure on solids', href: 'tools/solid-pressure.html', gcse: true, po: true, ks3: true,
    desc: 'Walk on snow in trainers, snowshoes, skis or stiletto heels: pressure = force ÷ area.' },
  { topic: 'forces', icon: 'pressure', name: 'Pressure in fluids & upthrust', href: 'tools/fluid-pressure.html', gcse: true, po: true, ht: true, ks3: true,
    desc: 'Drag a pressure sensor down the face of a dam, open the spouts on a water tower, see why things float or sink, and take a crisp packet up Everest: p = h ρ g.' },
  // 4.5.6.1 Describing motion
  { topic: 'forces', icon: 'graph', name: 'Speed & distance–time', href: 'tools/speed.html', gcse: true, ks3: true,
    desc: 'Race objects and plot their distance–time graphs: speed = distance ÷ time. Includes typical speeds.' },
  { topic: 'forces', icon: 'graph', name: 'Distance, displacement, speed & velocity', href: 'tools/displacement.html', gcse: true, ht: true,
    desc: 'Follow a journey with bends and see why distance and displacement, and speed and velocity, are different.' },
  { topic: 'forces', icon: 'graph', name: 'Tangents on distance–time graphs', href: 'tools/displacement.html#tangent', gcse: true, ht: true,
    desc: 'Draw a tangent on a curved distance–time graph to find the speed at an instant.' },
  { topic: 'forces', icon: 'graph', name: 'Motion graphs', href: 'tools/motion-graphs.html', gcse: true, ht: true, ks3: true,
    desc: 'Drive a car or play a journey and watch distance–time and velocity–time graphs being drawn.' },
  { topic: 'forces', icon: 'parachute', name: 'Terminal velocity', href: 'tools/terminal.html', gcse: true, ks3: true,
    desc: 'A skydiver with weight and drag arrows that change with speed, a parachute and a live velocity–time graph.' },
  // 4.5.6.2 Newton's laws
  { topic: 'forces', icon: 'inertia', name: "Newton's first law & inertia", href: 'tools/first-law.html', ks3: true, gcse: true, ht: true,
    desc: 'Give a football, a bowling ball, a box of books and a car the same push, on Earth, the Moon or in deep space, and compare their inertial masses.' },
  { topic: 'forces', also: ['space'], icon: 'lander', name: 'Moon lander', href: 'tools/moon-lander.html', gcse: true, ks3: true,
    desc: 'Change the thrust to bring a lander down gently on the Moon, and see that balanced forces don’t stop it: they keep its speed the same.' },
  { topic: 'forces', icon: 'resultant', name: 'Acceleration', href: 'tools/acceleration.html', gcse: true, rp: true,
    desc: 'A trolley pulled by falling masses: how force and mass affect acceleration (F = m a). Plus the size of everyday accelerations.' },
  { topic: 'forces', icon: 'pairs', name: "Newton's third law pairs", href: 'tools/third-law.html', ks3: true, gcse: true,
    desc: 'Tap a force to find its partner. Spot the pairs that only look like pairs.' },
  // 4.5.6.3 Braking
  { topic: 'forces', icon: 'car', name: 'Stopping distances', href: 'tools/stopping.html', gcse: true, ht: true,
    desc: 'Thinking and braking distance with speed, reaction time, road conditions and worn brakes.' },
  { topic: 'forces', icon: 'car', name: 'Reaction time test', href: 'tools/reaction.html', gcse: true, ks3: true,
    desc: 'Measure your reaction time by braking for the car in front or catching a falling ruler. See how distractions change it, and what that does to thinking distance.' },
  // 4.5.7 Momentum
  { topic: 'forces', icon: 'collide', name: 'Momentum & collisions', href: 'tools/momentum.html', gcse: true, ht: true,
    desc: 'Make gliders on an air track stick or bounce and compare the total momentum before and after. Explosions, and how crumple zones reduce the force in a crash.' },

  // Electricity
  // 4.2.1 and 4.2.2 Current, potential difference, resistance; series and parallel circuits
  { topic: 'electricity', icon: 'conductor', name: 'Conductors & insulators', href: 'tools/conductors.html', ks3: true,
    desc: 'Clip materials into a circuit to see which ones conduct, and look inside to see the free electrons in metals and graphite.' },
  { topic: 'electricity', icon: 'circuit', name: 'Circuit builder', href: 'tools/circuits.html', gcse: true, ks3: true, rp: true,
    desc: 'Build circuits with UK symbols and measure V, I and R live. Lamps, diodes, LDRs, thermistors and fuses.' },
  { topic: 'electricity', icon: 'circuit', name: 'Resistance of a wire', href: 'tools/wire-resistance.html', gcse: true, rp: true,
    desc: 'Required practical: slide a crocodile clip along a wire, read the meters and plot resistance against length.' },
  { topic: 'electricity', icon: 'iv', name: 'I–V characteristics', href: 'tools/circuits.html', gcse: true, rp: true,
    desc: 'Plot the I–V graph for a resistor, filament lamp and diode, using the circuit builder’s results table.' },
  { topic: 'electricity', icon: 'ldr', name: 'Light-dependent resistors (LDRs)', href: 'tools/ldr.html', gcse: true,
    desc: 'Slide an LDR closer to a lamp or further away, read the meters and plot how its resistance changes with light intensity.' },
  // 4.2.3 Domestic uses and safety
  { topic: 'electricity', icon: 'plug', name: 'Mains electricity', href: 'tools/mains.html', gcse: true, ks3: true,
    desc: 'Watch the electrons in mains (a.c.) and battery (d.c.) circuits, wire a three-pin plug, and see how the earth wire and fuse keep you safe.' },
  // 4.2.4 Energy transfers
  { topic: 'electricity', icon: 'bill', name: 'Paying for electricity', href: 'tools/electricity-cost.html', gcse: true, ks3: true,
    desc: 'Switch on appliances and watch the meter count the energy and the cost, then work out E = P t in joules and kWh.' },
  { topic: 'electricity', icon: 'pylon', name: 'The National Grid', href: 'tools/grid.html', gcse: true, ht: true,
    desc: 'See how step-up and step-down transformers work, and why sending power at a high voltage wastes less energy.' },
  { topic: 'electricity', paper: [1, 2], icon: 'transformer', name: 'Transformers', href: 'tools/transformers.html', gcse: true, ht: true,
    desc: 'Change the turns on each coil to step the p.d. up or down, and see why transformers only work with a.c.' },
  // 4.2.5 Static electricity
  { topic: 'electricity', icon: 'static', name: 'Static electricity & electric fields', href: 'tools/static.html', gcse: true, po: true, ks3: true,
    desc: 'Rub rods to charge them, see attraction and repulsion, draw the electric field around charges, and make sparks with a Van de Graaff generator.' },

  // Magnetism
  // 4.7.1 Permanent and induced magnetism
  { topic: 'magnetism', icon: 'magnet', name: 'Bar magnet fields', href: 'tools/magnets.html', gcse: true, ks3: true,
    desc: 'Drag and turn magnets to see field lines, iron filings and attraction or repulsion. Plot the field with a compass.' },
  { topic: 'magnetism', icon: 'magnet', name: 'Earth’s magnetic field', href: 'tools/earth-field.html', gcse: true, ks3: true,
    desc: 'Use a compass to find the Earth’s field, and see why it is evidence for a magnetic core.' },
  // 4.7.2 The motor effect
  { topic: 'magnetism', icon: 'motor', name: 'Electromagnets & the motor effect', href: 'tools/electromagnetism.html', gcse: true, ks3: true, ht: true,
    desc: "See the fields around wires and solenoids in 3D, make an electromagnet, ring an electric bell, and use F = BIl and Fleming's left-hand rule to see how a DC motor turns." },
  { topic: 'magnetism', icon: 'electromagnet', name: 'Electromagnet strength', href: 'tools/electromagnet.html', gcse: true, ks3: true,
    desc: 'Wind a coil on an iron nail, lower it into a dish of paperclips and see how the number of turns and the current change how many it picks up.' },
  // 4.7.3 Induced potential
  { topic: 'magnetism', icon: 'wave', name: 'Electromagnetic induction', href: 'tools/electromagnetism.html#m=induction', gcse: true, po: true, ht: true,
    desc: 'Move a magnet in and out of a coil: induced p.d., alternating current and the generator effect.' },
  { topic: 'magnetism', icon: 'motor', name: 'Generators, loudspeakers & microphones', href: 'tools/generators.html', gcse: true, po: true, ht: true,
    desc: 'Turn a coil in a magnetic field and compare the output traces of alternators and dynamos. See how loudspeakers and microphones work.' },

  // Waves
  // 4.6.1 Waves in air, fluids and solids
  { topic: 'waves', icon: 'wave', name: 'Transverse & longitudinal waves', href: 'tools/waves.html', gcse: true, ks3: true,
    desc: 'Beads on a string and a slinky side by side: crests, troughs, compressions and rarefactions, with v = fλ.' },
  { topic: 'waves', icon: 'ripple', name: 'Ripple tank', href: 'tools/ripple-tank.html', gcse: true, ks3: true, rp: true,
    desc: 'Reflection, refraction and diffraction, with a ruler and strobe for the required practical.' },
  { topic: 'waves', icon: 'wave', name: 'Waves in a solid', href: 'tools/solid-waves.html', gcse: true, rp: true,
    desc: 'Required practical: measure the frequency, wavelength and speed of waves on a vibrating string and in a metal rod.' },
  { topic: 'waves', icon: 'sound', name: 'Measuring the speed of sound', href: 'tools/speed-of-sound.html', gcse: true, ks3: true,
    desc: 'Time a bang across a field, clap in step with an echo, or read two microphones on an oscilloscope.' },
  { topic: 'waves', icon: 'sound', name: 'Sound on an oscilloscope', href: 'tools/sound.html', gcse: true, ks3: true, ht: true,
    desc: 'Change frequency and amplitude, hear the result, and link them to pitch and loudness. Hearing range and ultrasound.' },
  { topic: 'waves', icon: 'sound', name: 'Echo sounding & ultrasound scans', href: 'tools/echo.html', gcse: true, po: true, ht: true, ks3: true,
    desc: 'Time an echo to map the sea bed, build up a picture of an unborn baby and find hidden cracks in metal.' },
  { topic: 'waves', icon: 'quake', name: 'Seismic waves', href: 'tools/seismic.html', gcse: true, po: true, ht: true,
    desc: 'Watch P and S waves travel through the Earth, and see how the S-wave shadow zone shows the outer core is liquid.' },
  // 4.6.2 Electromagnetic waves
  { topic: 'waves', icon: 'spectrum', name: 'Electromagnetic spectrum', href: 'tools/em-spectrum.html', ks3: true, gcse: true, ht: true,
    desc: 'Explore every region: wavelength, frequency, uses, dangers and how it is made.' },
  { topic: 'waves', icon: 'heat', name: 'Infrared radiation', href: 'tools/infrared.html', gcse: true, rp: true,
    desc: 'Use a Leslie cube to find out how the type of surface affects the infrared radiated and absorbed.' },
  { topic: 'waves', icon: 'eye', name: 'Pinhole camera & the eye', href: 'tools/pinhole.html', ks3: true,
    desc: 'Make an image with a pinhole camera, see why a bigger hole blurs it and a lens sharpens it, and how the eye focuses light.' },
  { topic: 'waves', icon: 'ray', name: 'Light box & lenses', href: 'tools/light-box.html', gcse: true, ks3: true, rp: true, rpPo: true,
    desc: 'Shine rays through glass blocks, prisms, mirrors and lenses: refraction, total internal reflection and lens ray diagrams.' },
  { topic: 'waves', icon: 'prism', name: 'Colour & filters', href: 'tools/colour.html', gcse: true, po: true, ks3: true,
    desc: 'Split white light with a prism and filters, see coloured objects under coloured light, and compare smooth, rough and see-through surfaces.' },
  // 4.6.3 Black body radiation
  { topic: 'waves', icon: 'heat', name: 'Black body radiation & the greenhouse effect', href: 'tools/black-body.html', gcse: true, ht: true, ks3: true,
    desc: 'See how temperature changes the radiation an object gives out, why its temperature levels off, and how greenhouse gases keep the Earth warm.' },

  // Energy
  // 4.1.1 Energy stores, changes and power
  { topic: 'energy', icon: 'stores', name: 'Energy stores', href: 'tools/energy.html', gcse: true, ks3: true,
    desc: 'Follow energy between stores: a ball thrown upwards, a car braking, a kettle boiling, a skate ramp and a pendulum.' },
  { topic: 'energy', icon: 'launcher', name: 'Elastic energy launcher', href: 'tools/launcher.html', gcse: true,
    desc: 'Stretch a spring to launch a trolley, measure its speed and height, and see why doubling the extension stores four times the energy.' },
  { topic: 'energy', icon: 'heat', name: 'Specific heat capacity', href: 'tools/shc.html', gcse: true, rp: true,
    desc: 'Heat a 1 kg block, record energy and temperature, and find c from the gradient.' },
  { topic: 'energy', icon: 'stores', name: 'Power: comparing two motors', href: 'tools/power.html', gcse: true, ks3: true,
    desc: 'Two motors lift loads through a height. Time them and work out which has the greater power: P = E ÷ t. Try the mystery motors.' },
  // 4.1.2 Conservation and dissipation of energy
  { topic: 'energy', icon: 'heat', name: 'Conduction, convection & radiation', href: 'tools/heat.html', gcse: true, ks3: true,
    desc: 'See the three ways energy is transferred by heating, including a convection current in a beaker.' },
  { topic: 'energy', icon: 'heat', name: 'Thermal insulation', href: 'tools/insulation.html', gcse: true, rp: true, rpPo: true,
    desc: 'Compare insulating materials by how quickly a beaker of hot water cools, and see how its walls change how fast a house cools.' },
  { topic: 'energy', icon: 'efficiency', name: 'Efficiency', href: 'tools/efficiency.html', gcse: true, ks3: true, ht: true,
    desc: 'Work out the efficiency of everyday devices from Sankey diagrams, step by step, then practise with marked questions.' },
  // 4.1.3 National and global energy resources
  { topic: 'energy', icon: 'wind', name: 'Energy resources', href: 'tools/resources.html', gcse: true, ks3: true,
    desc: 'Compare renewable and non-renewable resources for reliability, pollution and cost, and meet demand through the day.' },

  // Particles
  // 4.3.1 and 4.3.2 Density, changes of state and internal energy
  { topic: 'particles', icon: 'gas', name: 'Density', href: 'tools/density.html', gcse: true, rp: true, ks3: true,
    desc: 'Measure mass and volume of regular and irregular objects (a eureka can) and liquids, and calculate density.' },
  { topic: 'particles', icon: 'particles', name: 'States of matter', href: 'tools/states.html', gcse: true, ks3: true,
    desc: 'Heat or cool water and watch the particles. Heating curve, latent heat and internal energy.' },
  { topic: 'particles', icon: 'latent', name: 'Specific latent heat', href: 'tools/latent-heat.html', gcse: true,
    desc: 'Heat ice and see the temperature stay the same as it melts and boils. Then measure the specific latent heat of fusion and of vaporisation.' },
  // 4.3.3 Particle model and pressure
  { topic: 'particles', icon: 'particles', name: 'Brownian motion & diffusion', href: 'tools/brownian.html', ks3: true,
    desc: 'Watch a smoke particle jiggle as air particles hit it, and watch a gas and a liquid spread out by diffusion.' },
  { topic: 'particles', icon: 'gas', name: 'Gas pressure', href: 'tools/gas.html', gcse: true, ht: true, ks3: true,
    desc: 'Change the volume and temperature of a gas in a cylinder and watch the pressure: pV = constant.' },

  // Atomic
  // 4.4.1 Atoms and isotopes
  { topic: 'atomic', icon: 'atom', name: 'Atom builder', href: 'tools/atom.html', gcse: true, ks3: true,
    desc: 'Add protons, neutrons and electrons. Make ions and isotopes.' },
  { topic: 'atomic', icon: 'history', name: 'History of the atom', href: 'tools/atom-history.html', gcse: true,
    desc: 'Follow how the model of the atom changed from plum pudding to Bohr, including Rutherford scattering.' },
  // 4.4.2 Atoms and nuclear radiation
  { topic: 'atomic', icon: 'radiation', name: 'Alpha, beta & gamma', href: 'tools/radiation.html', gcse: true,
    desc: 'Find out how far alpha, beta and gamma get through paper, aluminium and lead.' },
  { topic: 'atomic', icon: 'equation', name: 'Nuclear equations', href: 'tools/nuclear.html', gcse: true,
    desc: 'Complete alpha, beta and gamma decay equations for real isotopes, then watch the nucleus decay.' },
  { topic: 'atomic', icon: 'halflife', name: 'Half-life', href: 'tools/half-life.html', gcse: true, ht: true,
    desc: 'Watch nuclei decay at random, or throw dice as a model of decay, and find the half-life from the graph.' },
  { topic: 'atomic', icon: 'radiation', name: 'Contamination, irradiation & background', href: 'tools/background.html', gcse: true,
    desc: 'Learn the difference between contamination and irradiation, and where background radiation comes from.' },
  // 4.4.3 Hazards and uses of radiation
  { topic: 'atomic', icon: 'radiation', name: 'Uses of radiation', href: 'tools/uses.html', gcse: true,
    desc: 'Find out why thickness gauges, smoke alarms and medical tracers each need a particular type of radiation and half-life.' },
  // 4.4.4 Nuclear fission and fusion
  { topic: 'atomic', icon: 'fission', name: 'Nuclear fission & fusion', href: 'tools/fission.html', gcse: true, po: true,
    desc: 'Fire neutrons at uranium-235 to start a chain reaction, and push in control rods to slow it.' },

  // Space
  // 4.8.1 Solar system, life cycle of a star, orbits
  { topic: 'space', icon: 'moon', name: 'Earth, Sun & Moon', href: 'tools/sky.html', ks3: true,
    desc: 'See what causes day and night, the seasons (Earth’s tilt) and the phases of the Moon.' },
  { topic: 'space', icon: 'orbit', name: 'Planets, moons & satellites', href: 'tools/planets.html', gcse: true, po: true, ks3: true,
    desc: 'Watch the planets orbit the Sun, and see the biggest moons and how artificial satellites orbit the Earth.' },
  { topic: 'space', icon: 'star', name: 'Stars, galaxies & light years', href: 'tools/stars.html', ks3: true,
    desc: 'Compare the Sun with other stars to scale, explore the Milky Way and other galaxies, and see how far a light year is.' },
  { topic: 'space', icon: 'star', name: 'Life cycle of a star', href: 'tools/star-life.html', gcse: true, po: true,
    desc: 'Follow a star’s life from a nebula to a white dwarf, neutron star or black hole.' },
  { topic: 'space', icon: 'orbit', name: 'Orbits', href: 'tools/orbits.html', gcse: true, po: true, ht: true,
    desc: 'Change a satellite’s speed to see whether it orbits or escapes.' },
  // 4.8.2 Red-shift
  { topic: 'space', icon: 'redshift', name: 'Red-shift', href: 'tools/redshift.html', gcse: true, po: true,
    desc: 'See how light from galaxies moving away from us gives evidence for the Big Bang.' },

  // Chemistry
  { topic: 'chemistry', paper: 1, icon: 'ptable', name: 'Periodic table', href: 'tools/periodic-table.html', ks3: true, gcse: true,
    desc: 'Tap any element for its electron structure, atom diagram, group, period and the ion it forms.' },
  { topic: 'chemistry', paper: 1, icon: 'bond', name: 'Bonding', href: 'tools/bonding.html', ks3: true, gcse: true,
    desc: 'Choose two elements to see ionic, covalent or metallic bonding as dot and cross diagrams, with the exam answer.' },
  { topic: 'chemistry', paper: 1, icon: 'electrolysis', name: 'Electrolysis', href: 'tools/electrolysis.html', gcse: true, ht: true, rp: true,
    desc: 'Watch ions move to the electrodes in molten compounds and solutions, predict and test the products, and see how aluminium is extracted.' },
  { topic: 'chemistry', paper: 1, icon: 'profile', name: 'Reaction profiles & energy changes', href: 'tools/reaction-profiles.html', ks3: true, gcse: true, ht: true, rp: true,
    desc: 'Exothermic and endothermic reactions: drag a reaction profile, add a catalyst, measure the temperature change in a polystyrene cup, and use bond energies.' },
  { topic: 'chemistry', paper: 2, icon: 'flask', name: 'Rates of reaction', href: 'tools/rates.html', gcse: true, ht: true, rp: true,
    desc: 'Collect gas in a syringe, time the disappearing cross and watch particles collide. Concentration, temperature, surface area and catalysts, and the rate from a tangent.' },

  // Skills and reference
  { topic: 'reference', icon: 'equation', name: 'Equation explorer', href: 'tools/equations.html', ks3: true, gcse: true, ht: true,
    desc: 'Every AQA equation in one place. Rearrange any of them and calculate.' },
  { topic: 'reference', icon: 'graph', name: 'Practical graph plotter', href: 'tools/graph-plotter.html', ks3: true, gcse: true, rp: true,
    desc: 'Type in your own results and plot them, then choose a straight line or a curve of best fit to find the gradient, the equation of the line and any anomalies.' },
  { topic: 'reference', icon: 'equation', name: 'Calculation practice', href: 'tools/practice.html', ks3: true, gcse: true, ht: true,
    desc: 'Practise random questions on any AQA equation and check the worked answer, or put one on the board for the class.' },
  { topic: 'reference', icon: 'list', name: 'Quick quizzes', href: 'tools/quiz.html', ks3: true, gcse: true,
    desc: 'Self-marking quizzes. Do one on your own for revision, or show the QR code on the board so the whole class can answer on their iPads.' },
  { topic: 'reference', icon: 'rag', name: 'Revision checklist', href: 'tools/checklist.html', gcse: true,
    desc: 'Mark every GCSE Physics spec point red, amber or green, then fill your gaps with a quiz on the points you’re least sure of.' },
  { topic: 'reference', icon: 'redo', name: 'Practise my mistakes', href: 'tools/quiz.html#mistakes', ks3: true, gcse: true,
    desc: 'Questions you’ve got wrong are kept here for you to try again. Get one right and it comes off the list.' },
  { topic: 'reference', icon: 'cards', name: 'Key words & flashcards', href: 'tools/keywords.html', ks3: true, gcse: true,
    desc: 'Learn the key words for KS3 and GCSE Physics with flashcards you turn over, or look them up in the word list, by topic.' },
  { topic: 'reference', icon: 'list', name: 'Spec index', href: 'tools/spec.html', ks3: true, gcse: true,
    desc: 'Find any AQA or KS3 specification point and go straight to the tools that cover it.' },
  { topic: 'reference', icon: 'units', name: 'Units, prefixes & standard form', href: 'tools/units.html', ks3: true, gcse: true,
    desc: 'Convert between prefixes such as kilo, milli and nano on a ladder of powers of ten, and watch the decimal point move to write numbers in standard form. New practice questions every time.' },
  { topic: 'reference', icon: 'stores', name: 'Uncertainty & means', href: 'tools/uncertainty.html', ks3: true, gcse: true,
    desc: 'Read the scales on a ruler, measuring cylinder, thermometer, newtonmeter and ammeter. Find the mean and ± uncertainty of repeat readings, and see accuracy against precision.' },
];

const TOOL_ICONS = {
  resultant: '<path d="M12 12h8M12 12V4M12 12l6-6"/><path d="M18 3l2 1-1 2M18 10l2 2-2 2M10 6l2-2 2 2"/>',
  freebody: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8V3M12 14.2V21M14.2 12H20.500M9.800 12H5"/><path d="M10 5l2-2 2 2M10 19l2 2 2-2M18.500 10l2 2-2 2"/>',
  contact: '<rect x="3" y="8" width="6" height="8" rx="1"/><rect x="15" y="8" width="6" height="8" rx="1"/><path d="M12 6v2M12 11v2M12 16v2"/>',
  pairs: '<path d="M3 12h7M21 12h-7"/><path d="M7 9l3 3-3 3M17 9l-3 3 3 3"/>',
  lander: '<path d="M8 11V8l2-3h4l2 3v3M6 11h12v4H6zM7 15l-3 5M17 15l3 5M2.5 20h3M18.5 20h3M10.5 15l-1 2h5l-1-2"/>',
  inertia: '<rect x="11" y="9" width="9" height="8" rx="1"/><path d="M3 11h5M5 15h3M2 20h20"/>',
  graph: '<path d="M4 20V4M4 20h16"/><path d="M7 16l4-5 3 3 5-7"/>',
  car: '<path d="M3 16v-3l2-5h11l3 5h2v3z"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  launcher: '<path d="M2 19h20M21 8v11M21 13l-2-2-2 4-2-4-2 4-2-4"/><rect x="3" y="10" width="7" height="5" rx="1"/><circle cx="5" cy="17" r="1.500"/><circle cx="9" cy="17" r="1.500"/>',
  latent: '<path d="M4 3h16l-6 8v3h-4v-3z"/><path d="M12 16v2M6 17v5h12v-5"/>',
  spring: '<path d="M12 2v3l-5 2 10 2-10 2 10 2-10 2 5 2v3"/><rect x="9" y="20" width="6" height="2"/>',
  lever: '<path d="M2 10l20 -2"/><path d="M12 9l-3 9h6z"/>',
  circuit: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M10 3v4M14 4v2" /><circle cx="12" cy="19" r="2.5"/>',
  iv: '<path d="M12 3v18M3 12h18"/><path d="M5 19l14-14"/>',
  electromagnet: '<path d="M8 3h8M12 3v15"/><path d="M8.5 6.5l7 1.5M8.5 9.5l7 1.5M8.5 12.5l7 1.5"/><rect x="10" y="18" width="4" height="5" rx="2"/>',
  conductor: '<circle cx="12" cy="8" r="5"/><path d="M10 13v2h4v-2M2 20h6M16 20h6M12 15v2"/><path d="M8 20l2-1M16 20l-2-1"/>',
  ldr: '<circle cx="13" cy="14" r="7"/><rect x="9.5" y="12.5" width="7" height="3"/><path d="M2 14h4M20 14h2M2 2l4 4m0 0V3m0 3H3M7 1l4 4m0 0V2m0 3H8"/>',
  magnet: '<rect x="3" y="9" width="18" height="6" rx="1"/><path d="M12 9v6"/><path d="M5 9c2-6 12-6 14 0" stroke-dasharray="2 2"/>',
  motor: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
  spectrum: '<path d="M2 12c1-4 2-4 3 0s2 4 3 0 1.5-4 2.5 0 1.5 4 2 0 1-4 1.5 0 1 4 1.5 0 .7-4 1 0 .7 4 1 0 .5-3 .7 0 .5 3 .8 0"/>',
  wave: '<path d="M2 12c2.5-7 5-7 7.5 0s5 7 7.5 0 3.5-5 5-3"/>',
  ripple: '<path d="M4 6v12M8 6v12M12 6v12"/><path d="M15 9a4 4 0 0 1 0 6M18 7a7 7 0 0 1 0 10"/>',
  ray: '<path d="M2 8l7 2 6 6 7 2"/><rect x="8" y="5" width="8" height="14" rx="1"/>',
  stores: '<path d="M5 20V10M10 20V4M15 20v-7M20 20v-3"/>',
  efficiency: '<path d="M4 18a8 8 0 0 1 16 0"/><path d="M12 18l4-6"/>',
  heat: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/>',
  particles: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="8" r="2.5"/><circle cx="9" cy="17" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  gas: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><circle cx="15" cy="9" r="1.5"/><circle cx="12" cy="15" r="1.5"/>',
  atom: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  radiation: '<circle cx="12" cy="12" r="2"/><path d="M12 10L8 3a9 9 0 0 1 8 0zM13.7 13l7.3 1a9 9 0 0 1-4 7zM10.3 13L3 14a9 9 0 0 0 4 7z"/>',
  halflife: '<path d="M4 4v16h16"/><path d="M5 6c3 0 4 6 7 8s5 3 8 3"/>',
  orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="6"/><circle cx="21" cy="11" r="1.5"/>',
  star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  redshift: '<path d="M3 12h4M17 12h4"/><path d="M7 12c1-4 1.5-4 2.5 0s2 4 3 0 2-4 4.5 0"/>',
  parachute: '<path d="M3 10a9 7 0 0 1 18 0z"/><path d="M3 10l8 9M21 10l-8 9M12 10v9"/>',
  collide: '<rect x="2" y="9" width="7" height="6" rx="1"/><rect x="15" y="9" width="7" height="6" rx="1"/><path d="M10 12h2M12 10l2 2-2 2"/>',
  weight: '<path d="M8 8h8l3 12H5z"/><circle cx="12" cy="5" r="2"/>',
  pressure: '<path d="M12 3v10M8 9l4 4 4-4"/><path d="M4 18h16M6 21h12"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  plug: '<rect x="5" y="9" width="14" height="11" rx="2"/><path d="M9 9V4M15 9V4M12 20v2"/>',
  bill: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  pylon: '<path d="M8 21l4-18 4 18M9 14h6M10 9h4M4 7h16"/>',
  static: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  sound: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  quake: '<path d="M2 12h4l2-6 3 12 3-9 2 3h6"/>',
  prism: '<path d="M12 4l8 15H4z"/><path d="M2 12l8 0M16 12l6-3M16 13l6 1M16 14l6 4"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  wind: '<path d="M12 12V22M12 12L6 4M12 12l8-2M12 12l-6 7"/>',
  fission: '<circle cx="12" cy="12" r="4"/><circle cx="4" cy="5" r="1.5"/><circle cx="20" cy="5" r="1.5"/><circle cx="20" cy="19" r="1.5"/><path d="M5.5 6l3 3M18.5 6l-3 3M18.5 18l-3-3"/>',
  moon: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  units: '<path d="M3 17h18M5 17v-4M9 17v-6M13 17v-4M17 17v-6"/>',
  ptable: '<rect x="2" y="5" width="4" height="4"/><rect x="18" y="5" width="4" height="4"/><rect x="2" y="9" width="4" height="4"/><rect x="6" y="9" width="4" height="4"/><rect x="10" y="9" width="4" height="4"/><rect x="14" y="9" width="4" height="4"/><rect x="18" y="9" width="4" height="4"/><rect x="2" y="13" width="20" height="4"/><path d="M6 13v4M10 13v4M14 13v4M18 13v4"/>',
  electrolysis: '<path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M4 13h16"/><path d="M9 3v13M15 3v13"/><path d="M7 3h4M13 3h4"/>',
  profile: '<path d="M3 20h18M4 4v16"/><path d="M5 14h3c3 0 3-8 6-8s3 11 6 11h1"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
  bond: '<circle cx="8" cy="12" r="5"/><circle cx="16" cy="12" r="5"/><circle cx="12" cy="10" r=".8" fill="currentColor"/><path d="M11 13.5l2 2M13 13.5l-2 2"/>',
  transformer: '<rect x="6" y="4" width="12" height="16" rx="1"/><path d="M2 8h4M2 11h4M2 14h4M18 8h4M18 11h4M18 14h4M18 17h4"/>',
  cards: '<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3M7 12h5M7 16h3"/>',
  rag: '<circle cx="5" cy="5" r="2.5" fill="currentColor"/><circle cx="5" cy="12" r="2.5"/><circle cx="5" cy="19" r="2.5"/><path d="M11 5h10M11 12h10M11 19h10"/>',
  redo: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.5 3v5h-5"/><path d="M9 12l2.2 2.4L15.5 10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  equation: '<path d="M4 7h7M7.5 3.5v7M4 17h7M14 5l6 6M20 5l-6 6M14 15h6M14 19h6"/>',
};

function toolIcon(key) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${TOOL_ICONS[key] || ''}</svg>`;
}
