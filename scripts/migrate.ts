import { connect } from "./db";

connect()
  .then(({ where, client }) => {
    console.log(`✓ Database migrated: ${where}`);
    client.close();
  })
  .catch((e) => {
    console.error(`✗ ${(e as Error).message}`);
    process.exit(1);
  });
