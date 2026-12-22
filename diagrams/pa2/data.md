# GEO-21 · Logical data model

![Seven entities](data.svg)

The diagram extends table 7.4. Green tables support the three-place demonstration. Blue tables cover later application functions and evaluation. Each arrow runs from one parent to zero or more children. Each listed foreign key is required.

- A place owns passages, reference images and feedback reports. Each saved_place row links one profile to one place. Its two columns form a composite primary key to prevent duplicate saves.
- An evaluation_run describes a batch across places. Store dataset version, model, parameters and place IDs in configuration. Store aggregate measures in metrics. A single place foreign key would misrepresent a multi-place run.
- Use a PostGIS GiST index on coordinates and a B-tree on passage(place_id, language). Reject blank sources or missing verification dates. Keep licence evidence with each reference image. Set the pgvector dimension when the embedding model is fixed.
- Keep raw tourist scans out of reference_image. Store preferences without location history. Remove personal details from feedback before storage. Restrict deletion of a place while evidence references it.
- Check duplicate saves, missing parents and missing sources with negative inserts when the database is implemented. The DOT file is the editable design. SQL migrations are a separate implementation task.
