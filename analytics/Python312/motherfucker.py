def div(x):
    d=[]
    for i in range(2,int(x**0.5)+1):
        if x%i==0:
            d.append(i)
            d.append(x//i)
    return d
def p(x):
    return x>1 and all(x%i!=0 for i in range(2,int(x**0.5)+1))
for x in range(13475125,14000000,5):
    d=[i for i in div(x)if p(i)==1]
    ch=[i for i in div(x)]
    if len(d)==len(ch)==5:
        print(x,max(d))
