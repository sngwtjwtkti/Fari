# Valet Strider (concept, partly verified)
A walking laundry-folding robot: 16 Jansen-linkage legs on two gearmotors, fold board, camera head. Cost estimate $481 (59% from listings).
Run: `ENGINE_GATES=feasibility,fit,printable,dynamics,render python3 ../../run_gates.py . --quick`
- **Proven in simulation:** the 480x340 deck prints as six tiles; walks forward at about 17 cm/s without tipping (MuJoCo), carries 1.5 kg, survives a 10 N shove, and a 3-legs-per-side control falls over as it must.
- **Not proven:** no hardware; the drivetrain from each motor to its 8 cranks and link-to-link interference are not designed; joint friction is unmeasured; picking a crumpled T-shirt up (25% per try in cloth simulation), fold-board centering and shelving are open; face recognition is not built.
- Not a full engine product yet: no firmware, twin or strength model, so only these gates apply.
