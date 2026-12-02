export const organs = [
  {
    "id": "heart",
    "name": "Heart",
    "system": "Cardiovascular",
    "job": "Blood circulation",
    "desc": "A muscular pump that sends blood to the lungs and the rest of the body.",
    "loc": "Between the lungs, behind the sternum.",
    "parts": [
      [
        "Aortic valve",
        "Opens as blood leaves the left ventricle and closes to limit backflow."
      ],
      [
        "Right ventricle",
        "Pumps blood toward the lungs."
      ],
      [
        "Left ventricle",
        "Pumps blood into the aorta."
      ]
    ],
    "model": "heart-female/v1.3/assets/3d-vh-f-heart.glb",
    "color": "#bb685d",
    "tissue": "Cardiac muscle",
    "micro": "Cardiac muscle cells contract together to move blood.",
    "note": "The coronary arteries supply the heart muscle itself."
  },
  {
    "id": "brain",
    "name": "Brain",
    "system": "Nervous",
    "job": "Control and coordination",
    "desc": "Processes sensory inputs and coordinates movement, memory and many automatic functions.",
    "loc": "Within the skull.",
    "parts": [
      [
        "Cerebrum",
        "Supports perception, voluntary movement and thinking."
      ],
      [
        "Cerebellum",
        "Helps coordinate movement and balance."
      ],
      [
        "Brainstem",
        "Connects the brain and spinal cord and regulates vital functions."
      ]
    ],
    "model": "brain-female/v1.4/assets/3d-allen-f-brain.glb",
    "color": "#ce9298",
    "tissue": "Nervous tissue",
    "micro": "Neurons carry signals and glial cells help maintain the environment around them.",
    "note": "Blood vessels deliver oxygen and nutrients to brain tissue."
  },
  {
    "id": "lungs",
    "name": "Lungs",
    "system": "Respiratory",
    "job": "Gas exchange",
    "desc": "Exchange oxygen and carbon dioxide between air and blood.",
    "loc": "On both sides of the heart in the chest.",
    "parts": [
      [
        "Bronchi",
        "Conduct air to each lung."
      ],
      [
        "Alveoli",
        "Microscopic air sacs where gases diffuse."
      ],
      [
        "Pleura",
        "Thin membranes that line the lungs and chest wall."
      ]
    ],
    "model": "lung-female/v1.4/assets/3d-vh-f-lung.glb",
    "color": "#d48a8d",
    "tissue": "Alveolar tissue",
    "micro": "Thin alveolar walls sit close to a network of capillaries.",
    "note": "The diaphragm helps draw air into the lungs by contracting."
  },
  {
    "id": "liver",
    "name": "Liver",
    "system": "Digestive",
    "job": "Nutrient processing",
    "desc": "Processes nutrients, makes bile and modifies substances carried in the blood.",
    "loc": "Mostly on the upper right side of the abdomen.",
    "parts": [
      [
        "Right lobe",
        "The larger anatomical lobe."
      ],
      [
        "Left lobe",
        "Extends across the upper abdomen."
      ],
      [
        "Hepatic vessels",
        "Carry blood into and out of the liver."
      ]
    ],
    "model": "liver-female/v1.2/assets/3d-vh-f-liver.glb",
    "color": "#a96757",
    "tissue": "Hepatic lobules",
    "micro": "Hepatocytes are arranged around channels that carry blood toward central veins.",
    "note": "The liver receives blood from both the hepatic artery and the portal vein."
  },
  {
    "id": "kidneys",
    "name": "Kidneys",
    "system": "Urinary",
    "job": "Blood filtration",
    "desc": "Filter blood, regulate fluid and electrolytes, and produce urine.",
    "loc": "Toward the back of the abdomen, on either side of the spine.",
    "parts": [
      [
        "Cortex",
        "Outer region containing most glomeruli."
      ],
      [
        "Medulla",
        "Inner region involved in concentrating urine."
      ],
      [
        "Renal pelvis",
        "Funnel that directs urine into the ureter."
      ]
    ],
    "model": "kidney-female-left/v1.3/assets/3d-vh-f-kidney-l.glb",
    "color": "#b3736a",
    "tissue": "Nephrons",
    "micro": "A nephron includes a filter and a tubule that modifies the filtrate.",
    "note": "Both kidneys are shown in this reference view."
  },
  {
    "id": "eye",
    "name": "Eye",
    "system": "Sensory",
    "job": "Vision",
    "desc": "Focuses light and converts it into neural signals for the brain.",
    "loc": "Within the bony orbit.",
    "parts": [
      [
        "Cornea",
        "Clear front surface that bends incoming light."
      ],
      [
        "Lens",
        "Changes shape to help focus near and far."
      ],
      [
        "Retina",
        "Light-sensitive tissue that starts visual processing."
      ]
    ],
    "model": "eye-female-left/v1.3/assets/3d-vh-f-eye-l.glb",
    "color": "#b0a38d",
    "tissue": "Retinal layers",
    "micro": "Rods and cones are photoreceptors that respond to light.",
    "note": "The optic nerve carries signals from the retina to the brain."
  },
  {
    "id": "intestine",
    "name": "Intestine",
    "system": "Digestive",
    "job": "Water absorption",
    "desc": "The small intestine absorbs most nutrients. The large intestine recovers water and helps form stool.",
    "loc": "Frames much of the abdominal cavity.",
    "parts": [
      [
        "Ascending colon",
        "Travels upward on the body's right."
      ],
      [
        "Transverse colon",
        "Crosses the upper abdomen."
      ],
      [
        "Descending colon",
        "Travels down the body's left."
      ]
    ],
    "model": "large-intestine-female/v1.3/assets/3d-sbu-f-large-intestine.glb",
    "color": "#c38777",
    "tissue": "Intestinal lining",
    "micro": "Goblet cells make mucus that helps protect the surface.",
    "note": "This specimen combines the small intestine and colon."
  },
  {
    "id": "pancreas",
    "name": "Pancreas",
    "system": "Endocrine / Digestive",
    "job": "Enzymes and hormones",
    "desc": "Produces digestive enzymes and hormones including insulin and glucagon.",
    "loc": "Behind the stomach, extending toward the spleen.",
    "parts": [
      [
        "Head",
        "Lies in the curve of the duodenum."
      ],
      [
        "Body",
        "Crosses the back of the upper abdomen."
      ],
      [
        "Tail",
        "Extends toward the spleen."
      ]
    ],
    "model": "pancreas-female/v1.3/assets/3d-vh-f-pancreas.glb",
    "color": "#cd9861",
    "tissue": "Pancreatic cells",
    "micro": "Acinar cells secrete digestive enzymes; islet cells release hormones into the blood.",
    "note": "The pancreas has both digestive and endocrine roles."
  },
  {
    "id": "skin",
    "name": "Skin",
    "system": "Integumentary",
    "job": "Barrier and sensation",
    "desc": "Provides a protective barrier and supports sensation and temperature regulation.",
    "loc": "Covers the external surface of the body.",
    "parts": [
      [
        "Epidermis",
        "Outermost layer that forms the main barrier."
      ],
      [
        "Dermis",
        "Connective tissue containing nerves, glands and blood vessels."
      ],
      [
        "Subcutaneous tissue",
        "A fatty layer beneath the skin that cushions and insulates."
      ]
    ],
    "model": "skin-female/v1.5/assets/3d-vh-f-skin.glb",
    "color": "#c28b73",
    "tissue": "Skin layers",
    "micro": "Keratinocytes are the predominant cells in the epidermis.",
    "note": "This specimen shows the body surface, not microscopic skin layers."
  }
];