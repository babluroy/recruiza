from app.graphs.screening.state import *
from langchain_openai import ChatOpenAI
from dotenv import load_dotenv
import os

load_dotenv()

llm = ChatOpenAI(
    model_name = "gpt-4.1-mini",
    temperature= 0.7,
    api_key=os.getenv("OPENAI_API_KEY")
)

# node 1 :extracts requirements from job description
def extractRequirements(state: RecruiterState):
    print(state)