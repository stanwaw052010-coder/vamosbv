import { connect } from "./db";
const { file } = connect();
console.log(`✓ Database migrated: ${file}`);
