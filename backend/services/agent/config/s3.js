// The client is constructed at module load, so the environment has to be
// populated before this module is evaluated. index.js calling dotenv.config()
// after its imports does not achieve that: ESM evaluates every imported
// module body first. Until now this only worked because llmModels.js happened
// to be imported earlier and loads dotenv itself.
import "dotenv/config"
import { S3Client} from "@aws-sdk/client-s3";

export const s3=new S3Client({
    region:process.env.AWS_REGION,
    credentials:{
        accessKeyId:process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey:process.env.AWS_SECRET_KEY
    }
})