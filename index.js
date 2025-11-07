const express = require("express");
const cors = require('cors');
require('dotenv').config();
const jwt = require('jsonwebtoken');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const admin = require('firebase-admin');
const app = express();
const port = process.env.PORT || 3000;



const serviceAccount = require("./bids-store-auth-firebase-admin-key.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});



// middleware
app.use(cors());
app.use(express.json());

const verifyFirebaseToken = async (req, res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization) {
       return res.status(401).send({ message: "Unauthorized Access" });
    }

    const token = authorization.split(' ')[1];

    if (!token) {
       return res.status(401).send({ message: "Unauthorized Access" });
    }

    // Verify token with firebase admin sdk

    try {
        const decoded = await admin.auth().verifyIdToken(token);
        console.log(decoded);
        tokenEmail = decoded.email;

        next();

    }

    catch {
        return res.status(401).send({ message: "Unauthorized Access" });
    }

    

}

// const logger = (req, res, next) => {
//     console.log(`Received ${req.method} request for ${req.url}`);
//     next();
// }

const logger = (req, res, next) => {
    console.log('logging info')
    next();
}


// Firebase Token Verification Middleware

// const verifyFirebaseToken = async (req, res, next)=>{

//     const authorization = req.headers.authorization;



//     if(!authorization){
//         return res.status(401).send({message: "Unauthorized Access"});
//     }


//     const token = authorization.split(' ')[1];


//     if(!token){
//         return res.status(401).send({message: "Unauthorized Access"});
//     }


// verify token with firebase admin sdk

// try {
//     const decoded = await admin.auth().verifyIdToken(token);

//     tokenEmail = decoded.email;
//     console.log('999999990000', tokenEmail)
//     // console.log('after token verification', decoded);

//     next();

// }
// catch {
//     return res.status(401).send({ message: "Unauthorized Access" });

// }

   



// const verifyFirebaseToken = async (req, res, next) =>{
//     if(!req.headers.authorization){
//         return res.status(401).send({message: "Ja bhag!"});
//     }

//     const token = req.headers.authorization.split(' ')[1];

//     if(!token){
//         return res.status(401).send({message:"Ja Vagh!"});
//     }

//  // Verify the token with Firebase Admin SDK


//     try{
//       const userInfo =  await admin.auth().verifyIdToken(token);
//       req.token_email = userInfo.email;
//       console.log('after token verification', userInfo);
//       return next();

//     }

//     catch{
//        console.log('error in token verification');
//        return res.status(401).send({message:"Ja Vagh!"});
//     }

// }

// Verify JWT Token Middleware
// const verifyJWTToken = async (req, res, next) => {
//     const authorization = req.headers.authorization;
//     if (!authorization) {
//         return res.status(401).send({ message: "Unauthorized Access" });
//     }

//         const token = authorization.split(' ')[1];

//         if(!token){
//             return res.status(401).send({message: "Unauthorized Access"});
//         }


//         jwt.verify(token, process.env.JWT_SECRET, (err, decoded)=>{

//             if(err){
//                 return res.status(401).send({message: "UnAuthorized Access"});
//             }

//         console.log('after decoded', decoded);
//         // token payload should include { email: 'user@example.com' }
//         req.token_email = decoded.email;

//         next();
//     });
// }






const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.idjuiiz.mongodb.net/?appName=Cluster0`;


const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});


async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();


        const db = client.db("bidStoreDb");
        const productsCollection = db.collection("products");
        const bidsCollection = db.collection('Bids');
        const userCollection = db.collection("bidUsers")



        // jwt related api
        app.post('/getToken', async (req, res) => {
            const loggedUser = req.body;
            // Sign token with a clear payload containing the user's email
            const token = jwt.sign({ email: loggedUser.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
            res.send({ token });
        })


        // user related api

        app.post('/users', async (req, res) => {

            const newUser = req.body;

            const email = newUser.email;
            const query = { email: email };
            const existingUser = await userCollection.findOne(query)

            if (existingUser) {
                res.send({ msg: "User Already Exist" });
            }
            else {
                const result = await userCollection.insertOne(newUser);
                res.send(result);
            }


        });





        // products related api

        app.get('/products', async (req, res) => {

            const email = req.query.email;
            const query = {}
            if (email) {
                query.email = email
            }



            const cursor = productsCollection.find(query);
            const result = await cursor.toArray();
            res.send(result);
        });

        app.get('/recentProducts', async (req, res) => {
            const cursor = productsCollection.find().sort({ created_at: -1 }).limit(6);
            const result = await cursor.toArray();
            res.send(result);
        })


        app.get('/products/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await productsCollection.findOne(query);
            res.send(result);
        });






        app.post('/products', verifyFirebaseToken, async (req, res) => {
            console.log('headers in the post', req.headers);
            const newProduct = req.body;
            const result = await productsCollection.insertOne(newProduct);
            res.send(result);

        });



        app.patch('/products/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const updatedProduct = req.body;
            const update = { $set: { name: updatedProduct.name, valuetion: updatedProduct.valuetion, dream: updatedProduct.dream } };
            const result = await productsCollection.updateOne(query, update);
            res.send(result);
        });


        app.delete('/products/:id', async (req, res) => {
            const id = req.params.id;
            let query = { _id: new ObjectId(id) };
            const result = await productsCollection.deleteOne(query);
            res.send(result);

        });



        // Bids related api

        // app.get('/myBids', async (req, res) => {

        //     const email = req.query.email;
        //     console.log(email)
        //     const query = {}
        //     if (email) {
        //         query.bidder_email = email;
        //     }
        //     const cursor = bidsCollection.find(query);
        //     const result = await cursor.toArray();
        //     res.send(result);
        // });




        app.get('/products/bids/:productId', async (req, res) => {
            const productId = req.params.productId;

            const query = { product: productId };

            const cursor = bidsCollection.find(query).sort({ bid_price: -1 });

            const result = (await cursor.toArray());
            res.send(result);
        });



        // // Bids with firebase token verification
        //  app.get('/myBids', logger, verifyFirebaseToken, async (req, res)=>{
        //     const email = req.query.email;
        //     console.log(req)

        //     const query  = {};
        //     if(email){

        //         if(email !== req.token_email){
        //             return res.status(403).send({message: "Forbidden Access"});
        //         }

        //         query.buyer_email = email;
        //     }


        //     const cursor = bidsCollection.find(query);
        //     const result = await cursor.toArray();
        //     res.send(result);
        // })


        app.get('/myBids', verifyFirebaseToken, async (req, res) => {

            const email = req.query.email;
            const query = {}
            if (email) {

                query.buyer_email = email;
                if (email !== tokenEmail) {
                    return res.status(403).send({ message: "Forbidden Access" });
                }
            }

            const cursor = bidsCollection.find(query);
            const result = await cursor.toArray();
            res.send(result);

        })




        app.post('/bids', async (req, res) => {
            const newBid = req.body;
            const result = await bidsCollection.insertOne(newBid);
            res.send(result);
        });


        app.delete('/myBids/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await bidsCollection.deleteOne(query);
            res.send(result);
        });




        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }
    finally {

    }
}
run().catch(console.dir);



app.get('/', (req, res) => {
    res.send("Bid Store Server is Running")
});




app.listen(port, () => {
    console.log(`Bid Store Server is running on port: ${port}`);
});