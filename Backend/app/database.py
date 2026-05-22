import logging
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from pymongo.errors import ConfigurationError, InvalidURI, PyMongoError, ServerSelectionTimeoutError

from .config import settings

logger = logging.getLogger(__name__)


class InMemoryInsertOneResult:
    def __init__(self, inserted_id: ObjectId):
        self.inserted_id = inserted_id


class InMemoryCursor:
    def __init__(self, documents: list[dict]):
        self._documents = documents
        self._index = 0

    def __aiter__(self):
        self._index = 0
        return self

    async def __anext__(self):
        if self._index >= len(self._documents):
            raise StopAsyncIteration
        value = self._documents[self._index]
        self._index += 1
        return value


class InMemoryCollection:
    def __init__(self):
        self._documents: list[dict] = []

    async def find_one(self, filter: dict) -> dict | None:
        for document in self._documents:
            if all(document.get(key) == value for key, value in filter.items()):
                return document
        return None

    async def insert_one(self, document: dict) -> InMemoryInsertOneResult:
        if document.get("_id") is None:
            document["_id"] = ObjectId()
        self._documents.append(document)
        return InMemoryInsertOneResult(document["_id"])

    def find(self, filter: dict | None = None, sort: list[tuple[str, int]] | None = None):
        documents = self._documents
        if filter:
            documents = [doc for doc in documents if all(doc.get(key) == value for key, value in filter.items())]
        if sort:
            for key, direction in reversed(sort):
                documents.sort(key=lambda doc: doc.get(key), reverse=(direction < 0))
        return InMemoryCursor(documents)


def create_mongo_client() -> tuple[AsyncIOMotorClient | None, bool]:
    try:
        connector = MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=5000)
        connector.admin.command("ping")
        connector.close()
        client = AsyncIOMotorClient(settings.mongo_uri, serverSelectionTimeoutMS=5000)
        return client, False
    except (ConfigurationError, InvalidURI, ServerSelectionTimeoutError, PyMongoError) as error:
        logger.warning(
            "MongoDB connection failed (%s). Falling back to in-memory storage."
            " Set a valid MONGODB_URI or run a local MongoDB service.",
            error,
        )
        return None, True


client, use_in_memory = create_mongo_client()

if use_in_memory or client is None:
    users_collection = InMemoryCollection()
    predictions_collection = InMemoryCollection()
else:
    db = client[settings.database_name]
    users_collection = db.users
    predictions_collection = db.predictions