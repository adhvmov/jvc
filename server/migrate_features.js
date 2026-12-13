const { Client } = require('pg');

async function migrate() {
    const client = new Client({
        connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/jvc'
    });

    await client.connect();

    try {
        console.log('Starting migration...');

        // 1. Create features table if not exists
        await client.query(`
      CREATE TABLE IF NOT EXISTS features (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        image_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // 2. Extract unique feature names from old product_features
        // Assuming product_features currently has a column that stores the name
        // If we already changed the schema, this might be tricky.
        // Let's assume we are doing this BEFORE the schema change or we renamed the old column.

        // Check if feature_name exists
        const columnCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='product_features' AND column_name='feature_name';
    `);

        if (columnCheck.rows.length === 0) {
            console.log('feature_name column not found. Skipping extraction.');
        } else {
            const namesResult = await client.query('SELECT DISTINCT feature_name FROM product_features WHERE feature_name IS NOT NULL');
            const names = namesResult.rows.map(r => r.feature_name);

            console.log(`Found ${names.length} unique features to migrate.`);

            for (const name of names) {
                await client.query('INSERT INTO features (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [name]);
            }

            // 3. Add feature_id column to product_features
            await client.query('ALTER TABLE product_features ADD COLUMN IF NOT EXISTS feature_id INTEGER');

            // 4. Update feature_id based on name and make name nullable
            await client.query(`
          UPDATE product_features pf
          SET feature_id = f.id
          FROM features f
          WHERE pf.feature_name = f.name
        `);

            await client.query('ALTER TABLE product_features ALTER COLUMN feature_name DROP NOT NULL');

            // 5. Ensure unique constraint exists for ON CONFLICT
            await client.query(`
                ALTER TABLE product_features DROP CONSTRAINT IF EXISTS product_features_product_id_feature_id_key;
                ALTER TABLE product_features ADD CONSTRAINT product_features_product_id_feature_id_key UNIQUE(product_id, feature_id);
            `);

            console.log('Associations and constraints updated.');
        }

        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await client.end();
    }
}

migrate();
